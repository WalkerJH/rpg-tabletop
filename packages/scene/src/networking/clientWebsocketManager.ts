import type { ClientSceneEvent, ServerEvent } from "@repo/sharedTypes";
import { sanitizeServerEvent } from "@repo/validation";
import { networking } from "../constants.js";
import type { ConnectionStatus, ServerEventSource } from "../types.js";

type EventListener = (event: ServerEvent) => void;
type StatusListener = (status: ConnectionStatus) => void;

/**
 * Manages the WebSocket connection to the server.
 *
 * Queues events from this client if the connection is down, and
 * queues events from the server if the client is not ready yet.
 */
export class ClientWebsocketManager implements ServerEventSource {
  private clientId: string | null = null;
  private status: ConnectionStatus = "closed";
  private socket: WebSocket | null = null;

  private eventListeners = new Set<EventListener>();
  private statusListeners = new Set<StatusListener>();

  private serverEventQueue: ServerEvent[] = [];
  private clientEventQueue: ClientSceneEvent[] = [];

  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  private isCleanedUp = false;

  public constructor(private serverUrl: string = networking.defaultServerUrl) {}

  /** Open the connection and start receiving server events. */
  public connect(): void {
    if (this.isCleanedUp) {
      throw new Error("Failed to connect due to a cleaned up network manager");
    }
    if (this.socket || this.reconnectTimer) return;

    this.setStatus("connecting");

    const socket = new WebSocket(this.serverUrl);
    this.socket = socket;

    socket.onopen = () => {
      this.reconnectAttempt = 0;
      this.setStatus("open");
      this.flushOutbox(socket);
    };
    socket.onmessage = (wsEvent) => {
      const event = sanitizeServerEvent(String(wsEvent.data));
      if (!event) return;
      if (event.type === "welcome") {
        this.clientId = event.clientId;
      }
      if (this.eventListeners.size === 0) {
        this.bufferInboundEvent(event);
        return;
      }
      this.dispatchEvent(event);
    };
    socket.onerror = () => {
      console.error("WebSocket connection error");
    };
    socket.onclose = () => {
      this.socket = null;
      this.scheduleReconnect();
    };
  }

  /** Subscribe to server events; returns an unsubscribe function. */
  public onEvent(listener: EventListener): () => void {
    const wasEmpty = this.eventListeners.size === 0;
    this.eventListeners.add(listener);
    if (wasEmpty) {
      this.flushInboundBuffer();
    }
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  /** Subscribe to connection status changes; returns an unsubscribe function. */
  public onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  /** The client ID assigned by the server, or null before the welcome event. */
  public getClientId(): string | null {
    return this.clientId;
  }

  /** Current connection status, for consumers that display it. */
  public getStatus(): ConnectionStatus {
    return this.status;
  }

  /** Send an event to the server, or queue it if the connection is down. */
  public send(event: ClientSceneEvent): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(event));
      return;
    }
    if (this.clientEventQueue.length >= networking.outboxLimit) {
      // Prefer recent intent over stale state when the queue overflows.
      this.clientEventQueue.shift();
      console.warn("Outbound message queue overflow, dropping oldest message");
    }
    this.clientEventQueue.push(event);
  }

  /** Tear down the connection, pending reconnects, and all subscriptions. */
  public cleanUp(): void {
    this.isCleanedUp = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onmessage = null;
      this.socket.onerror = null;
      this.socket.onclose = null;
      this.socket.close();
      this.socket = null;
    }
    this.eventListeners.clear();
    this.statusListeners.clear();
    this.clientEventQueue.length = 0;
    this.serverEventQueue.length = 0;
    this.clientId = null;
    this.status = "closed";
  }

  private flushOutbox(socket: WebSocket): void {
    while (this.clientEventQueue.length > 0) {
      socket.send(JSON.stringify(this.clientEventQueue.shift()));
    }
  }

  private bufferInboundEvent(event: ServerEvent): void {
    if (this.serverEventQueue.length >= networking.inboundEventBufferLimit) {
      // Prefer recent state over stale state when the buffer overflows
      this.serverEventQueue.shift();
      console.warn("Inbound event buffer overflow, dropping oldest event");
    }
    this.serverEventQueue.push(event);
  }

  private flushInboundBuffer(): void {
    const buffered = this.serverEventQueue;
    this.serverEventQueue = [];
    for (const event of buffered) {
      this.dispatchEvent(event);
    }
  }

  private dispatchEvent(event: ServerEvent): void {
    for (const listener of this.eventListeners) {
      try {
        listener(event);
      } catch (error) {
        console.error("Event listener threw an error", error);
      }
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    this.setStatus("connecting");
    const delay = Math.min(
      networking.reconnectBaseDelayMs * 2 ** this.reconnectAttempt,
      networking.reconnectMaxDelayMs,
    );
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private setStatus(status: ConnectionStatus): void {
    if (this.status === status) return;
    this.status = status;
    for (const listener of this.statusListeners) {
      listener(status);
    }
  }
}

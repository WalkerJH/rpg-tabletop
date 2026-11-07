import type { ClientSceneEvent, ServerEvent } from "@repo/sharedTypes";
import { sanitizeServerEvent } from "@repo/validation";
import { networking } from "./constants.js";
import type { ConnectionStatus, ServerEventSource } from "./types.js";

type EventListener = (event: ServerEvent) => void;
type StatusListener = (status: ConnectionStatus) => void;

/**
 * Owns the WebSocket connection to the server. Incoming messages are
 * validated, then pushed to subscribers; outgoing messages are queued while
 * the connection is down and flushed once it opens.
 */
export class ClientNetworkManager implements ServerEventSource {
  private clientId: string | null = null;
  private status: ConnectionStatus = "closed";
  private socket: WebSocket | null = null;
  private eventListeners = new Set<EventListener>();
  private statusListeners = new Set<StatusListener>();
  private outbox: ClientSceneEvent[] = [];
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

    try {
      this.socket = new WebSocket(this.serverUrl);
    } catch (error) {
      console.error("Failed to open a WebSocket connection", error);
      this.socket = null;
      this.scheduleReconnect();
      return;
    }

    this.socket.onopen = () => {
      this.reconnectAttempt = 0;
      this.setStatus("open");
      this.flushOutbox();
    };
    this.socket.onmessage = (wsEvent) => {
      const event = sanitizeServerEvent(String(wsEvent.data));
      if (!event) return;
      if (event.type === "welcome") {
        this.clientId = event.clientId;
      }
      for (const listener of this.eventListeners) {
        listener(event);
      }
    };
    this.socket.onerror = () => {
      console.error("WebSocket connection error");
    };
    this.socket.onclose = () => {
      this.socket = null;
      this.scheduleReconnect();
    };
  }

  public onEvent(listener: EventListener): () => void {
    this.eventListeners.add(listener);
    return () => {
      this.eventListeners.delete(listener);
    };
  }

  public onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  public getClientId(): string | null {
    return this.clientId;
  }

  /** Current connection status, for consumers that display it. */
  public getStatus(): ConnectionStatus {
    return this.status;
  }

  public send(event: ClientSceneEvent): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(event));
      return;
    }
    if (this.outbox.length >= networking.outboxLimit) {
      // Prefer recent intent over stale state when the queue overflows.
      this.outbox.shift();
      console.warn("Outbound message queue overflow, dropping oldest message");
    }
    this.outbox.push(event);
  }

  /** Tear down the connection, pending reconnects, and all subscriptions. */
  public cleanUp(): void {
    this.isCleanedUp = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    const socket = this.socket;
    this.socket = null;
    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      socket.close();
    }
    this.eventListeners.clear();
    this.statusListeners.clear();
    this.outbox.length = 0;
    this.clientId = null;
    this.status = "closed";
  }

  private flushOutbox(): void {
    // Only called from `onopen`, where the socket exists and is open.
    const socket = this.socket;
    if (!socket) return;
    while (this.outbox.length > 0) {
      socket.send(JSON.stringify(this.outbox.shift()));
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

import type { ClientSceneEvent, ServerEvent } from "@repo/sharedTypes";
import { PubSub } from "@repo/utils";
import { sanitizeServerEvent } from "@repo/validation";
import { networking } from "./constants.js";
import type { ConnectionStatus, ServerEventSource } from "./types.js";

type WebsocketEvents = {
  serverEvent: ServerEvent;
  statusChange: ConnectionStatus;
};

/**
 * Manages the WebSocket connection to the server.
 *
 * Holds client events in the outbox if the connection is down, and
 * buffers server events until the consumer is marked ready.
 */
export class ClientWebsocketManager implements ServerEventSource {
  private clientId: string | null = null;
  private status: ConnectionStatus = "closed";
  private socket: WebSocket | null = null;

  private events = new PubSub<WebsocketEvents>();

  private isReady = false;
  private inboundEventBuffer: ServerEvent[] = [];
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
      if (!this.isReady) {
        this.bufferInboundEvent(event);
        return;
      }
      this.events.emit("serverEvent", event);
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
  public onEvent(listener: (event: ServerEvent) => void): () => void {
    return this.events.on("serverEvent", listener);
  }

  /** Subscribe to connection status changes; returns an unsubscribe function. */
  public onStatusChange(
    listener: (status: ConnectionStatus) => void,
  ): () => void {
    return this.events.on("statusChange", listener);
  }

  /**
   * Signal that consumers are ready to process server events. Events that
   * arrived earlier are buffered and replayed once, then events are
   * delivered as they arrive.
   */
  public markReady(): void {
    if (this.isReady) return;
    this.isReady = true;
    this.flushInboundBuffer();
  }

  /** The client ID assigned by the server, or null before the welcome event. */
  public getClientId(): string | null {
    return this.clientId;
  }

  /** Current connection status, for consumers that display it. */
  public getStatus(): ConnectionStatus {
    return this.status;
  }

  /** Send an event to the server, or hold it in the outbox if the connection is down. */
  public send(event: ClientSceneEvent): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(event));
      return;
    }
    if (this.outbox.length >= networking.outboxLimit) {
      // Prefer recent intent over stale state when the outbox overflows.
      this.outbox.shift();
      console.warn("Outbox overflow, dropping oldest message");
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
    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onmessage = null;
      this.socket.onerror = null;
      this.socket.onclose = null;
      this.socket.close();
      this.socket = null;
    }
    this.events.removeAllListeners();
    this.outbox.length = 0;
    this.inboundEventBuffer.length = 0;
    this.clientId = null;
    this.status = "closed";
    this.isReady = false;
  }

  private flushOutbox(socket: WebSocket): void {
    while (this.outbox.length > 0) {
      socket.send(JSON.stringify(this.outbox.shift()));
    }
  }

  private bufferInboundEvent(event: ServerEvent): void {
    if (this.inboundEventBuffer.length >= networking.inboundEventBufferLimit) {
      // Prefer recent state over stale state when the buffer overflows.
      this.inboundEventBuffer.shift();
      console.warn("Inbound event buffer overflow, dropping oldest event");
    }
    this.inboundEventBuffer.push(event);
  }

  private flushInboundBuffer(): void {
    const buffered = this.inboundEventBuffer;
    this.inboundEventBuffer = [];
    for (const event of buffered) {
      this.events.emit("serverEvent", event);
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
    this.events.emit("statusChange", status);
  }
}

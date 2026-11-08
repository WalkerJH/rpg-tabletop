import { PubSub } from "@repo/utils";
import type { ConnectionStatus, ServerEventSource } from "./types.js";

type WebsocketEvents<TServerEvent> = {
  serverEvent: TServerEvent;
  statusChange: ConnectionStatus;
};

/** Options for adapting the manager to custom event shapes. */
export type ClientWebsocketManagerOptions<TServerEvent> = {
  /** URL of the websocket endpoint.*/
  serverUrl: string;
  /** Base delay for the first reconnect attempt, in milliseconds. */
  reconnectBaseDelayMs: number;
  /** Upper bound for the exponential reconnect backoff, in milliseconds. */
  reconnectMaxDelayMs: number;
  /** Maximum number of client messages held in the outbox while disconnected. */
  outboxLimit: number;
  /** Maximum number of inbound messages buffered until the consumer is ready. */
  inboundEventBufferLimit: number;
  /**
   * Parse a raw websocket message into a server event.
   * Returning null drops the message.
   */
  parseServerEvent: (raw: string) => TServerEvent | null;
  /**
   * Return the client id assigned by the server from a server event, or
   * null when the event carries none.
   */
  getClientIdFromEvent: (event: TServerEvent) => string | null;
};

/**
 * Manages the WebSocket connection to the server.
 *
 * Holds client events in the outbox if the connection is down, and
 * buffers server events until the consumer is marked ready.
 *
 * Event shapes are supplied by the consumer: parsing and client id
 * extraction are injected via options, so the manager is agnostic of any
 * concrete server event shape.
 */
export class ClientWebsocketManager<TServerEvent, TClientEvent>
  implements ServerEventSource<TServerEvent, TClientEvent>
{
  private readonly serverUrl: string;
  private readonly reconnectBaseDelayMs: number;
  private readonly reconnectMaxDelayMs: number;
  private readonly outboxLimit: number;
  private readonly inboundEventBufferLimit: number;
  private clientId: string | null = null;
  private status: ConnectionStatus = "closed";
  private socket: WebSocket | null = null;

  private events = new PubSub<WebsocketEvents<TServerEvent>>();

  private isReady = false;
  private inboundEventBuffer: TServerEvent[] = [];
  private outbox: TClientEvent[] = [];

  private readonly parseServerEvent: (raw: string) => TServerEvent | null;
  private readonly getClientIdFromEvent: (event: TServerEvent) => string | null;

  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  public constructor(options: ClientWebsocketManagerOptions<TServerEvent>) {
    this.parseServerEvent = options.parseServerEvent;
    this.getClientIdFromEvent = options.getClientIdFromEvent;
    this.serverUrl = options.serverUrl;
    this.reconnectBaseDelayMs = options.reconnectBaseDelayMs;
    this.reconnectMaxDelayMs = options.reconnectMaxDelayMs;
    this.outboxLimit = options.outboxLimit;
    this.inboundEventBufferLimit = options.inboundEventBufferLimit;
  }

  /** Open the connection and start receiving server events. */
  public connect(): void {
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
      const event = this.parseServerEvent(String(wsEvent.data));
      if (!event) return;
      const clientId = this.getClientIdFromEvent(event);
      if (clientId !== null) {
        this.clientId = clientId;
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
  public onEvent(listener: (event: TServerEvent) => void): () => void {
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
  public send(event: TClientEvent): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(event));
      return;
    }
    if (this.outbox.length >= this.outboxLimit) {
      // Prefer recent intent over stale state when the outbox overflows.
      this.outbox.shift();
      console.warn("Outbox overflow, dropping oldest message");
    }
    this.outbox.push(event);
  }

  /**
   * Tear down the connection, pending reconnects, and transport state.
   *
   * Subscriptions are owned by their callers, which release them via the
   * unsubscribe functions; they are deliberately kept intact so a manager
   * reused across React remounts (StrictMode) keeps listeners registered
   * between teardown and reconnect.
   */
  public cleanUp(): void {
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

  private bufferInboundEvent(event: TServerEvent): void {
    if (this.inboundEventBuffer.length >= this.inboundEventBufferLimit) {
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
      this.reconnectBaseDelayMs * 2 ** this.reconnectAttempt,
      this.reconnectMaxDelayMs,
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

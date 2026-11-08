/** Connection state of the link to the server. */
export type ConnectionStatus = "connecting" | "open" | "closed";

/**
 * Interface for communicating with the server.
 *
 * Defaults to the shared scene event shapes; parameterize it to reuse the
 * interface with custom event shapes.
 */
export type ServerEventSource<TServerEvent, TClientEvent> = {
  /** Subscribe to validated server events. Returns an unsubscribe function. */
  onEvent(listener: (event: TServerEvent) => void): () => void;
  /** Subscribe to connection status changes. Returns an unsubscribe function. */
  onStatusChange(listener: (status: ConnectionStatus) => void): () => void;
  /**
   * Send a client event. While the connection is not open, messages are
   * held in the outbox and flushed once it opens.
   */
  send(event: TClientEvent): void;
  /** Client identifier assigned by the server, or null before the welcome. */
  getClientId(): string | null;
  /** Current connection status, for consumers that display it. */
  getStatus(): ConnectionStatus;
  /**
   * Signal that consumers are ready to process server events. Events that
   * arrive before this are buffered and replayed once it is given.
   */
  markReady(): void;
};

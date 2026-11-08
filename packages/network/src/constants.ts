/** Constants related to the client/server WebSocket connection. */
export const networking = {
  /** WebSocket URL used when no server URL is provided. */
  defaultServerUrl: "ws://localhost:8080",
  /** Base delay for the first reconnect attempt, in milliseconds. */
  reconnectBaseDelayMs: 500,
  /** Upper bound for the exponential reconnect backoff, in milliseconds. */
  reconnectMaxDelayMs: 8000,
  /** Maximum number of client messages held in the outbox while disconnected. */
  outboxLimit: 128,
  /** Maximum number of inbound messages buffered until the consumer is ready. */
  inboundEventBufferLimit: 128,
};

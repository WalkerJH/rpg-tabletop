/** Constants related to the client/server WebSocket connection. */
export const networking = {
  /** WebSocket URL used to reach the game server. */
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

/** Builds the WebSocket URL for joining a specific session by its ID. */
export const getSessionServerUrl = (sessionId?: string) => {
  if (!sessionId) {
    throw new Error('Failed to build session URL due to missing session ID.')
  }
  return `${networking.defaultServerUrl}/ws/${sessionId}`;
}

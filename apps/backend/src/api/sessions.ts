import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import type { Hono } from "hono";
import type { Logger } from "pino";
import { SessionManager } from "../sessionManager";

const sessions: Map<string, SessionManager> = new Map();

export const createSessionsApi = (app: Hono, logger: Logger) => {
  app.post("/api/sessions/create", (c) => {
    const sessionId = crypto.randomUUID();
    sessions.set(sessionId, new SessionManager());
    logger.info({ sessionId }, "Session created");
    return c.json({ sessionId });
  });
};

const websocketSessionPattern = /^\/ws\/([A-Za-z0-9-]+)$/;

export const handleSessionUpgrade = (
  request: IncomingMessage,
  socket: Duplex,
  head: Buffer,
  logger: Logger,
) => {
  const pathname = new URL(request.url ?? "", "http://localhost").pathname;
  const sessionId = websocketSessionPattern.exec(pathname)?.[1];
  const session = sessionId ? sessions.get(sessionId) : undefined;

  if (!session) {
    logger.warn(
      { url: request.url },
      "Rejected websocket upgrade for unknown session",
    );
    socket.destroy();
    return;
  }

  session.handleUpgrade(request, socket, head);
};

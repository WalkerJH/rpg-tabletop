import type { IncomingMessage, Server } from "node:http";
import type { Duplex } from "node:stream";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { logger } from "./logger.js";
import { SessionManager } from "./sessionManager.js";

const app = new Hono();

const sessions: Map<string, SessionManager> = new Map();

app.use(async (c, next) => {
  const start = Date.now();

  await next();

  logger.info(
    {
      method: c.req.method,
      url: c.req.path,
      statusCode: c.res.status,
      durationMs: Date.now() - start,
    },
    "HTTP request handled",
  );
});

app.get("/sessions/create", (c) => {
  const sessionId = crypto.randomUUID();
  sessions.set(sessionId, new SessionManager());
  logger.info({ sessionId }, "Session created");
  return c.json({ sessionId });
});

app.notFound((c) => c.text("Not found", 404));

// Websocket upgrades are routed to the session named in the URL, so clients
// only ever join (and receive traffic for) the session they connected to.
const websocketSessionPattern = /^\/ws\/([A-Za-z0-9-]+)$/;

const handleUpgrade = (
  request: IncomingMessage,
  socket: Duplex,
  head: Buffer,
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

export const createHttpServer = () => {
  const server = serve({ fetch: app.fetch, port: 8080, hostname: "127.0.0.1" });

  server.on("upgrade", handleUpgrade);

  logger.info({ port: 8080, host: "127.0.0.1" }, "HTTP server running");

  return server as Server;
};

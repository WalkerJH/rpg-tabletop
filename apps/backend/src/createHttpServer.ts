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

app.post("/api/sessions/create", (c) => {
  const sessionId = crypto.randomUUID();
  sessions.set(sessionId, new SessionManager());
  logger.info({ sessionId }, "Session created");
  return c.json({ sessionId });
});

type AuthPayload = {
  email?: string;
  username?: string;
  password?: string;
  confirmPassword?: string;
};

app.post("/api/auth/create", async (c) => {
  const body: AuthPayload = await c.req.json().catch(() => ({}));
  logger.info(
    { email: body.email, username: body.username },
    "Account creation requested",
  );
  return c.json({ success: true });
});

app.post("/api/auth/login", async (c) => {
  const body: AuthPayload = await c.req.json().catch(() => ({}));
  logger.info({ email: body.email }, "Login requested");
  return c.json({ success: true });
});

app.notFound((c) => c.text("Not found", 404));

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
  const hostname = process.env.HOST;
  if (!hostname) {
    throw new Error(
      "Failed to initialize HTTP server due to missing hostname.",
    );
  }
  const server = serve({ fetch: app.fetch, port: 8080, hostname });

  server.on("upgrade", handleUpgrade);

  logger.info({ port: 8080, host: hostname }, "HTTP server running");

  return server as Server;
};

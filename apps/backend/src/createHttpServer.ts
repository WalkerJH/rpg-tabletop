import type { Server } from "node:http";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { createAuthApi } from "./api/auth.js";
import { createSessionsApi, handleSessionUpgrade } from "./api/sessions.js";
import { logger } from "./logger.js";

const app = new Hono();

app.use(async (_c, next) => {
  await next();
});

createSessionsApi(app, logger);

createAuthApi(app, logger);

app.notFound((c) => c.text("Not found", 404));

export const createHttpServer = () => {
  const hostname = process.env.HOST;
  if (!hostname) {
    throw new Error(
      "Failed to initialize HTTP server due to missing hostname.",
    );
  }
  const server = serve({ fetch: app.fetch, port: 8080, hostname });

  server.on("upgrade", handleSessionUpgrade);

  logger.info({ port: 8080, host: hostname }, "HTTP server running");

  return server as Server;
};

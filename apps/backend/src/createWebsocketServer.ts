import type { Server } from "node:http";
import { WebSocketServer } from "ws";
import { logger } from "./logger.js";

export const createWebSocketServer = (httpServer: Server) => {
  const wss = new WebSocketServer({ server: httpServer });

  wss.on("connection", (ws) => {
    const clientId = crypto.randomUUID();
    logger.info({ clientId }, "New client connected");

    ws.send("Welcome to the WebSocket server");

    ws.on("message", (data) => {
      const message = data.toString();
      logger.debug({ clientId, message }, "Received WebSocket message");

      for (const client of wss.clients) {
        if (client !== ws && client.readyState === 1) {
          client.send(message);
        }
      }
    });

    ws.on("close", () => {
      logger.info({ clientId }, "Client disconnected");
    });

    ws.on("error", (error) => {
      logger.error({ clientId, err: error }, "Client error");
    });
  });

  logger.info("WebSocket server running");

  return wss;
};

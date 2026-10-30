import type { Server } from "node:http";
import { WebSocketServer } from "ws";

export const createWebSocketServer = (httpServer: Server) => {
  const wss = new WebSocketServer({ server: httpServer });

  wss.on("connection", (ws) => {
    console.log("New client connected");

    ws.send("Welcome to the WebSocket server");

    ws.on("message", (data) => {
      const message = data.toString();
      console.log(`Received: ${message}`);

      for (const client of wss.clients) {
        if (client !== ws && client.readyState === 1) {
          client.send(message);
        }
      }
    });

    ws.on("close", () => {
      console.log("Client disconnected");
    });

    ws.on("error", (error) => {
      console.error(`Client error: ${error.message}`);
    });
  });

  console.log("Websocket server running");

  return wss;
};

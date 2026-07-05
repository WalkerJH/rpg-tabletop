import { WebSocketServer } from "ws";

export const createWebSocketServer = () => {
  const wss = new WebSocketServer();

  wss.on("connection", (ws) => {
    console.log("🔌 New client connected!");

    ws.send("Welcome to the WebSocket server!");

    ws.on("message", (data) => {
      const message = data.toString();
      console.log(`📩 Received: ${message}`);

      ws.send(`Server received: ${message}`);
    });

    ws.on("close", () => {
      console.log("❌ Client disconnected");
    });

    ws.on("error", (error) => {
      console.error(`⚠️ Client error: ${error.message}`);
    });
  });

  console.log("Websocket server running");
};

import { createHttpServer } from "./httpServer";
import { createWebSocketServer } from "./websocketServer";

createHttpServer();
createWebSocketServer();

console.log("Backend service running");

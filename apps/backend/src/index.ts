import { createHttpServer } from "./httpServer";
import { createWebSocketServer } from "./websocketServer";

const server = createHttpServer();
createWebSocketServer(server);

console.log("Backend service running");

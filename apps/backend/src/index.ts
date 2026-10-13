import { createHttpServer } from "./createHttpServer";
import { createWebSocketServer } from "./createWebsocketServer";

const server = createHttpServer();
createWebSocketServer(server);

console.log("Backend service running");

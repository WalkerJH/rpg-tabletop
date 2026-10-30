import { defaultGridConfig } from "@repo/scene";
import type { ClientSceneEvent, ServerSceneState } from "@repo/sharedTypes";
import { WebSocket, WebSocketServer } from "ws";
import { createHttpServer } from "./createHttpServer";

export class SessionManager {
  private httpServer: ReturnType<typeof createHttpServer>;
  private webSocketServer: WebSocketServer;

  private sceneState: ServerSceneState = {
    users: {},
    objects: {},
    gridConfig: defaultGridConfig,
  };

  private broadcastState() {
    const message = JSON.stringify(this.sceneState);

    for (const client of this.webSocketServer.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }

  public constructor() {
    this.httpServer = createHttpServer();

    this.webSocketServer = new WebSocketServer({ server: this.httpServer });

    this.webSocketServer.on("connection", (ws) => {
      const userId = crypto.randomUUID();
      this.sceneState.users[userId] = { id: userId };
      console.log(`Client connected.`);

      // Give the new client the current scene so it is in sync immediately.
      this.broadcastState();

      ws.on("message", (data) => {
        const message = data.toString();
        const messageData = JSON.parse(message) as ClientSceneEvent;
        console.log(`Received:\n${messageData.type}`);

        switch (messageData.type) {
          case "create": {
            this.sceneState.objects[messageData.id] = messageData.object;
            break;
          }
          case "destroy": {
            if (this.sceneState.objects[messageData.id]) {
              delete this.sceneState.objects[messageData.id];
            }
            break;
          }
          case "claim": {
            const sceneObject = this.sceneState.objects[messageData.objectId];
            if (sceneObject && sceneObject.posession === "idle") {
              sceneObject.posession = "client";
            }
            break;
          }
          case "relinquish": {
            const sceneObject = this.sceneState.objects[messageData.objectId];
            if (sceneObject) {
              sceneObject.posession = "idle";
            }
            break;
          }
          case "destination_change": {
            const sceneObject = this.sceneState.objects[messageData.objectId];
            if (sceneObject) {
              sceneObject.position = messageData.newDestination;
            }
            break;
          }
        }

        this.broadcastState();
      });

      ws.on("close", () => {
        delete this.sceneState.users[userId];
        this.broadcastState();
        console.log("Client disconnected");
      });

      ws.on("error", (error) => {
        console.error(`Client error: ${error.message}`);
      });
    });

    console.log("Session manager running.");
  }
}

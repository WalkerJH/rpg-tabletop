import { defaultGridConfig } from "@repo/scene";
import type {
  ClientSceneEvent,
  ServerEvent,
  ServerSceneState,
} from "@repo/sharedTypes";
import { sanitizeGridConfig } from "@repo/sharedTypes";
import { WebSocket, WebSocketServer } from "ws";
import { createHttpServer } from "./createHttpServer.js";
import { logger } from "./logger.js";

export class SessionManager {
  private httpServer: ReturnType<typeof createHttpServer>;
  private webSocketServer: WebSocketServer;

  private sceneState: ServerSceneState = {
    users: {},
    objects: {},
    gridConfig: defaultGridConfig,
    objectSequences: {},
  };

  private broadcast(event: ServerEvent, sender?: WebSocket) {
    const message = JSON.stringify(event);

    for (const client of this.webSocketServer.clients) {
      if (client === sender) continue;
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }

  private sendTo(client: WebSocket, event: ServerEvent) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(event));
    }
  }

  /**
   * Allocate the next sequence number for an object. Sequence numbers grow
   * monotonically so clients can drop stale out-of-order updates.
   */
  private nextSequence(id: string): number {
    const current = this.sceneState.objectSequences[id] ?? 0;
    const next = current + 1;
    this.sceneState.objectSequences[id] = next;
    return next;
  }

  public constructor() {
    this.httpServer = createHttpServer();

    this.webSocketServer = new WebSocketServer({ server: this.httpServer });

    this.webSocketServer.on("connection", (ws) => {
      const userId = crypto.randomUUID();
      this.sceneState.users[userId] = { id: userId };
      logger.info({ clientId: userId }, "Client connected");

      // Give the new client the current scene so it is in sync immediately.
      this.sendTo(ws, {
        type: "welcome",
        clientId: userId,
        state: this.sceneState,
      });

      ws.on("message", (data) => {
        const message = data.toString();
        const messageData = JSON.parse(message) as ClientSceneEvent;

        switch (messageData.type) {
          case "create": {
            const sequence = this.nextSequence(messageData.id);
            this.sceneState.objects[messageData.id] = messageData.object;
            this.broadcast(
              {
                type: "object_created",
                sequence,
                id: messageData.id,
                object: messageData.object,
              },
              ws,
            );
            logger.debug(
              {
                clientId: userId,
                objectId: messageData.id,
                objectData: messageData.object,
              },
              "Scene object created",
            );
            break;
          }
          case "destroy": {
            if (this.sceneState.objects[messageData.id]) {
              const sequence = this.nextSequence(messageData.id);
              delete this.sceneState.objects[messageData.id];
              this.broadcast(
                { type: "object_destroyed", sequence, id: messageData.id },
                ws,
              );
              logger.debug(
                { clientId: userId, objectId: messageData.id },
                "Scene object destroyed",
              );
            }
            break;
          }
          case "claim": {
            const sceneObject = this.sceneState.objects[messageData.objectId];
            if (sceneObject && sceneObject.posession === "idle") {
              const sequence = this.nextSequence(messageData.objectId);
              sceneObject.posession = { clientId: userId };
              this.broadcast(
                {
                  type: "object_possession_changed",
                  sequence,
                  id: messageData.objectId,
                  posession: sceneObject.posession,
                },
                ws,
              );
              logger.debug(
                { clientId: userId, objectId: messageData.objectId },
                "Scene object claimed",
              );
            }
            break;
          }
          case "relinquish": {
            const sceneObject = this.sceneState.objects[messageData.objectId];
            if (sceneObject) {
              const sequence = this.nextSequence(messageData.objectId);
              sceneObject.posession = "idle";
              this.broadcast(
                {
                  type: "object_possession_changed",
                  sequence,
                  id: messageData.objectId,
                  posession: "idle",
                },
                ws,
              );
              logger.debug(
                { clientId: userId, objectId: messageData.objectId },
                "Scene object relinquished",
              );
            }
            break;
          }
          case "destination_change": {
            const sceneObject = this.sceneState.objects[messageData.objectId];
            if (sceneObject) {
              const sequence = this.nextSequence(messageData.objectId);
              sceneObject.position = messageData.newDestination;
              this.broadcast(
                {
                  type: "object_moved",
                  sequence,
                  id: messageData.objectId,
                  position: messageData.newDestination,
                  movement: messageData.movement,
                },
                ws,
              );
              logger.debug(
                {
                  clientId: userId,
                  objectId: messageData.objectId,
                  newDestination: messageData.newDestination,
                },
                "Scene object moved",
              );
            }
            break;
          }
          case "grid_config_change": {
            // Sanitize untrusted client input before persisting it; the stored
            // value is also what late-joining clients receive via "welcome".
            this.sceneState.gridConfig = sanitizeGridConfig(
              messageData.gridConfig,
            );
            this.broadcast(
              {
                type: "grid_config_changed",
                gridConfig: this.sceneState.gridConfig,
              },
              ws,
            );
            logger.debug(
              { clientId: userId, gridConfig: this.sceneState.gridConfig },
              "Grid config changed",
            );
            break;
          }
        }
      });

      ws.on("close", () => {
        delete this.sceneState.users[userId];

        // Relinquish any objects still owned by this client.
        for (const [objectId, object] of Object.entries(
          this.sceneState.objects,
        )) {
          if (
            typeof object.posession === "object" &&
            object.posession.clientId === userId
          ) {
            const sequence = this.nextSequence(objectId);
            object.posession = "idle";
            this.broadcast(
              {
                type: "object_possession_changed",
                sequence,
                id: objectId,
                posession: "idle",
              },
              ws,
            );
          }
        }
      });

      ws.on("error", (error) => {
        logger.error({ clientId: userId, err: error }, "Client error");
      });
    });

    logger.info("Session manager running");
  }
}

import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import { defaultGridConfig } from "@repo/scene";
import type { ServerSceneEvent, ServerSceneState } from "@repo/sharedTypes";
import {
  getPossessionClientId,
  isIdlePossession,
  sanitizeClientSceneEvent,
} from "@repo/validation";
import { WebSocket, WebSocketServer } from "ws";
import { logger } from "./logger.js";

/**
 * Manages a single multiplayer session.
 */
export class SessionManager {
  private webSocketServer: WebSocketServer;

  private sceneState: ServerSceneState = {
    users: {},
    objects: {},
    gridConfig: defaultGridConfig,
  };

  private broadcast(event: ServerSceneEvent, sender?: WebSocket) {
    const message = JSON.stringify(event);

    for (const client of this.webSocketServer.clients) {
      if (client === sender) continue;
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }

  private sendTo(client: WebSocket, event: ServerSceneEvent) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(event));
    }
  }

  /** Completes a websocket upgrade for this session and starts handling the socket. */
  public handleUpgrade(request: IncomingMessage, socket: Duplex, head: Buffer) {
    this.webSocketServer.handleUpgrade(request, socket, head, (ws) => {
      this.webSocketServer.emit("connection", ws, request);
    });
  }

  public constructor() {
    this.webSocketServer = new WebSocketServer({ noServer: true });

    this.webSocketServer.on("connection", (ws) => {
      const userId = crypto.randomUUID();
      this.sceneState.users[userId] = { id: userId };
      logger.info({ clientId: userId }, "Client connected");

      this.sendTo(ws, {
        type: "welcome",
        clientId: userId,
        state: this.sceneState,
      });

      ws.on("message", (data) => {
        const messageData = sanitizeClientSceneEvent(data.toString());
        if (!messageData) {
          logger.warn(
            { clientId: userId },
            "Ignoring malformed client message",
          );
          return;
        }

        switch (messageData.type) {
          case "create": {
            this.sceneState.objects[messageData.id] = messageData.object;
            this.broadcast(
              {
                type: "object_created",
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
              delete this.sceneState.objects[messageData.id];
              this.broadcast(
                { type: "object_destroyed", id: messageData.id },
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
            if (sceneObject && isIdlePossession(sceneObject.possession)) {
              sceneObject.possession = { clientId: userId };
              this.broadcast(
                {
                  type: "object_possession_changed",
                  id: messageData.objectId,
                  possession: sceneObject.possession,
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
              sceneObject.possession = "idle";
              this.broadcast(
                {
                  type: "object_possession_changed",
                  id: messageData.objectId,
                  possession: "idle",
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
              sceneObject.position = messageData.newDestination;
              this.broadcast(
                {
                  type: "object_moved",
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
            this.sceneState.gridConfig = messageData.gridConfig;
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
          case "chat": {
            this.broadcast({
              type: "chat",
              id: crypto.randomUUID(),
              senderId: userId,
              content: messageData.content,
            });
            logger.debug(
              { clientId: userId, content: messageData.content },
              "Chat message received",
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
          if (getPossessionClientId(object.possession) === userId) {
            object.possession = "idle";
            this.broadcast(
              {
                type: "object_possession_changed",
                id: objectId,
                possession: "idle",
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

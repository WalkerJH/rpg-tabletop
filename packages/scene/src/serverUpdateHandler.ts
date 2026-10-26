import type { SceneEvent } from "@repo/sharedTypes";
import { Point } from "pixi.js";
import type { ClientScene } from "./index.js";

export class ServerUpdateHandler {
  public constructor(private scene: ClientScene) {
    this.scene.app.ticker.add(this.applyServerUpdates);
  }

  private applyServerUpdates = () => {
    const { eventsBuffer } = this.scene.networking;
    if (eventsBuffer.length === 0) return;

    const events = eventsBuffer.splice(0, eventsBuffer.length);

    for (const { sceneEvent } of events) {
      this.processEvent(sceneEvent);
    }
  };

  private processEvent(event: SceneEvent) {
    const object = this.scene.objects.get(event.objectId);
    if (!object) return;

    switch (event.type) {
      case "claim": {
        if (object.posession !== "client") {
          object.posession = "server";
          object.deselect();
        }
        break;
      }
      case "relinquish": {
        if (object.posession !== "client") {
          object.posession = "idle";
        }
        break;
      }
      case "destination_change": {
        if (object.posession !== "client") {
          object.destination = new Point(
            event.newDestination.x,
            event.newDestination.y,
          );
        }
        break;
      }
    }
  }

  public cleanUp() {
    this.scene.app.ticker.remove(this.applyServerUpdates);
  }
}

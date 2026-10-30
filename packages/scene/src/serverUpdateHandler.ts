import type { SceneObject, ServerSceneState } from "@repo/sharedTypes";
import { Point } from "pixi.js";
import { ClientSceneObject } from "./clientSceneObject.js";
import type { ClientScene } from "./index.js";

export class ServerUpdateHandler {
  public constructor(private scene: ClientScene) {
    this.scene.app.ticker.add(this.applyServerUpdates);
  }

  private applyServerUpdates = () => {
    const { serverStateBuffer } = this.scene.networking;
    if (serverStateBuffer.length === 0) return;

    const states = serverStateBuffer.splice(0, serverStateBuffer.length);
    const latestState = states.at(-1);
    if (latestState) {
      this.applyServerState(latestState);
    }
  };

  private applyServerState(state: ServerSceneState) {
    for (const [id, object] of this.scene.objects) {
      if (!state.objects[id]) {
        object.destroy({ children: true });
      }
    }

    for (const [id, serverObject] of Object.entries(state.objects)) {
      const object = this.scene.objects.get(id);
      if (object) {
        this.updateObject(object, serverObject);
      } else {
        this.createObject(id, serverObject);
      }
    }
  }

  private createObject(id: string, serverObject: SceneObject) {
    const object = new ClientSceneObject(
      this.scene,
      id,
      new Point(serverObject.position.x, serverObject.position.y),
      serverObject.imagePath,
    );

    if (serverObject.posession !== "idle") {
      object.posession = "server";
    }

    this.scene.app.stage.addChild(object);
  }

  private updateObject(object: ClientSceneObject, serverObject: SceneObject) {
    // The local client is authoritative while it owns the object.
    if (object.posession === "client") return;

    if (serverObject.posession === "idle") {
      object.posession = "idle";
    } else {
      object.posession = "server";
      object.deselect();
    }

    const destination = new Point(
      serverObject.position.x,
      serverObject.position.y,
    );
    if (!object.destination || !destination.equals(object.destination)) {
      object.destination = destination;
    }
  }

  public cleanUp() {
    this.scene.app.ticker.remove(this.applyServerUpdates);
  }
}

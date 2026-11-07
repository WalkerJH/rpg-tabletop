import type {
  SceneObject,
  ServerEvent,
  ServerSceneState,
  SimplePoint,
} from "@repo/sharedTypes";
import { Point } from "pixi.js";
import { ClientSceneObject } from "./clientSceneObject.js";
import type { ClientScene, ObjectServerTarget } from "./types.js";

/**
 * Applies batches of validated server events to the scene state, coalescing
 * per-object updates so each object receives at most one target per batch.
 */
export class SceneReconciler {
  public constructor(private scene: ClientScene) {}

  /** Apply a batch of server events to the scene. */
  public apply(events: ServerEvent[]): void {
    if (events.length === 0) return;

    const objectTargets = new Map<string, ObjectServerTarget>();
    for (const event of events) {
      this.handleEvent(event, objectTargets);
    }
    this.applyObjectTargets(objectTargets);
  }

  private handleEvent(
    event: ServerEvent,
    objectTargets: Map<string, ObjectServerTarget>,
  ) {
    switch (event.type) {
      case "welcome":
      case "sync": {
        this.applyServerState(event.state, objectTargets);
        break;
      }
      case "object_created": {
        this.createObject(event.id, event.object);
        break;
      }
      case "object_destroyed": {
        this.destroyObject(event.id);
        break;
      }
      case "object_moved": {
        this.updateObjectTarget(event.id, objectTargets, {
          position: event.position,
          movement: event.movement,
        });
        break;
      }
      case "object_possession_changed": {
        const current = objectTargets.get(event.id);
        if (current) {
          current.possession = event.possession;
        } else {
          objectTargets.set(event.id, {
            possession: event.possession,
          });
        }
        break;
      }
      case "grid_config_changed": {
        this.scene.grid.apply(event.gridConfig);
        break;
      }
    }
  }

  private applyServerState(
    state: ServerSceneState,
    objectTargets: Map<string, ObjectServerTarget>,
  ) {
    this.scene.grid.apply(state.gridConfig);

    for (const [id, object] of this.scene.objects) {
      if (!state.objects[id]) {
        object.destroy({ children: true });
      }
    }

    for (const [id, serverObject] of Object.entries(state.objects)) {
      const object = this.scene.objects.get(id);
      if (object) {
        this.updateObjectTarget(id, objectTargets, {
          position: serverObject.position,
          movement: "keyboard",
          possession: serverObject.possession,
        });
      } else {
        this.createObject(id, serverObject);
      }
    }
  }

  private createObject(id: string, serverObject: SceneObject) {
    if (this.scene.objects.has(id)) return;

    const object = new ClientSceneObject(
      this.scene,
      id,
      new Point(serverObject.position.x, serverObject.position.y),
      serverObject.imagePath,
    );

    object.applyServerTarget({
      position: serverObject.position,
      movement: "keyboard",
      possession: serverObject.possession,
    });

    this.scene.app.stage.addChild(object);
  }

  private destroyObject(id: string) {
    const object = this.scene.objects.get(id);
    if (object) {
      object.destroy({ children: true });
    }
  }

  private updateObjectTarget(
    id: string,
    objectTargets: Map<string, ObjectServerTarget>,
    target: ObjectServerTarget,
  ) {
    const current = objectTargets.get(id);
    objectTargets.set(id, {
      position:
        target.position ?? current?.position ?? this.getObjectPosition(id),
      movement: target.movement ?? current?.movement ?? "keyboard",
      possession: target.possession ?? current?.possession,
    });
  }

  private getObjectPosition(id: string): SimplePoint {
    const object = this.scene.objects.get(id);
    return object ? { x: object.x, y: object.y } : { x: 0, y: 0 };
  }

  private applyObjectTargets(objectTargets: Map<string, ObjectServerTarget>) {
    for (const [id, target] of objectTargets) {
      const object = this.scene.objects.get(id);
      if (!object) continue;
      object.applyServerTarget(target);
    }
  }
}

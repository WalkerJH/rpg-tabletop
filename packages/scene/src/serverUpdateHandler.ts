import type {
  MovementKind,
  Posession,
  SceneObject,
  ServerEvent,
  ServerSceneState,
  SimplePoint,
} from "@repo/sharedTypes";
import { Point } from "pixi.js";
import { ClientSceneObject } from "./clientSceneObject.js";
import { applyGridConfig } from "./gridManager.js";
import type { ClientScene } from "./index.js";

/**
 * Per-object authoritative state derived from server events between ticks.
 * If multiple events arrive for the same object in one frame, we collapse
 * them into the latest target so the client interpolates once.
 */
type ObjectTarget = {
  position?: SimplePoint;
  movement?: MovementKind;
  posession?: Posession;
};

export class ServerUpdateHandler {
  /**
   * Last-applied server sequence number per object. Used to drop stale
   * updates that may arrive out of order due to network jitter.
   */
  private lastSequenceByObject = new Map<string, number>();

  public constructor(private scene: ClientScene) {
    this.scene.app.ticker.add(this.applyServerUpdates);
  }

  private applyServerUpdates = () => {
    const events = this.scene.networking.consumeEvents();
    if (events.length === 0) return;

    const objectTargets = new Map<string, ObjectTarget>();

    for (const event of events) {
      if (!this.isEventCurrent(event)) continue;
      this.handleEvent(event, objectTargets);
    }

    for (const [id, target] of objectTargets) {
      const object = this.scene.objects.get(id);
      if (!object) continue;
      object.applyServerTarget(target);
    }
  };

  /** Check whether an event is newer than the last one applied for its object. */
  private isEventCurrent(event: ServerEvent): boolean {
    const { id, sequence } = getEventIdentity(event);
    if (id === null) return true;

    const last = this.lastSequenceByObject.get(id);
    if (last !== undefined && sequence <= last) {
      return false;
    }
    this.lastSequenceByObject.set(id, sequence);
    return true;
  }

  private handleEvent(
    event: ServerEvent,
    objectTargets: Map<string, ObjectTarget>,
  ) {
    switch (event.type) {
      case "welcome": {
        this.scene.networking.clientId = event.clientId;
        this.applyServerState(event.state);
        break;
      }
      case "sync": {
        this.applyServerState(event.state);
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
          // Preserve the position/movement from a move event in the same tick;
          // only the possession is authoritative here.
          current.posession = event.posession;
        } else {
          // Don't create a movement target at the current interpolated position;
          // that would clobber an in-flight interpolation to the object's real
          // authoritative position. Only the possession changes this tick.
          objectTargets.set(event.id, {
            posession: event.posession,
          });
        }
        break;
      }
      case "grid_config_changed": {
        applyGridConfig(this.scene, event.gridConfig);
        break;
      }
    }
  }

  private applyServerState(state: ServerSceneState) {
    const objectTargets = new Map<string, ObjectTarget>();
    this.lastSequenceByObject.clear();

    applyGridConfig(this.scene, state.gridConfig);

    for (const [id, seq] of Object.entries(state.objectSequences)) {
      this.lastSequenceByObject.set(id, seq);
    }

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
          posession: serverObject.posession,
        });
      } else {
        this.createObject(id, serverObject);
      }
    }

    for (const [id, target] of objectTargets) {
      const object = this.scene.objects.get(id);
      if (!object) continue;
      object.applyServerTarget(target);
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
      posession: serverObject.posession,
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
    objectTargets: Map<string, ObjectTarget>,
    target: ObjectTarget,
  ) {
    const current = objectTargets.get(id);
    objectTargets.set(id, {
      position:
        target.position ?? current?.position ?? this.getObjectPosition(id),
      movement: target.movement ?? current?.movement ?? "keyboard",
      posession: target.posession ?? current?.posession,
    });
  }

  private getObjectPosition(id: string): SimplePoint {
    const object = this.scene.objects.get(id);
    return object ? { x: object.x, y: object.y } : { x: 0, y: 0 };
  }

  public cleanUp() {
    this.scene.app.ticker.remove(this.applyServerUpdates);
  }
}

function getEventIdentity(event: ServerEvent): {
  id: string | null;
  sequence: number;
} {
  switch (event.type) {
    case "welcome":
    case "sync":
    // Grid config changes are not tied to an object sequence; they are always
    // applied as full-state replacements and are idempotent.
    case "grid_config_changed":
      return { id: null, sequence: 0 };
    case "object_created":
      return { id: event.id, sequence: event.sequence };
    case "object_destroyed":
      return { id: event.id, sequence: event.sequence };
    case "object_moved":
      return { id: event.id, sequence: event.sequence };
    case "object_possession_changed":
      return { id: event.id, sequence: event.sequence };
  }
}

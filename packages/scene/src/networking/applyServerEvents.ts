import type {
  SceneObject,
  ServerObjectUpdate,
  ServerSceneEvent,
  ServerSceneState,
} from "@repo/sharedTypes";
import { Point } from "pixi.js";
import { ClientSceneObject } from "../clientSceneObject.js";
import type { ClientScene } from "../types.js";

/** Apply a single server event to the scene. */
export const applyServerSceneEvent = (
  scene: ClientScene,
  event: ServerSceneEvent,
): void => {
  switch (event.type) {
    case "welcome":
    case "sync": {
      applyServerState(scene, event.state);
      break;
    }
    case "object_created": {
      createObject(scene, event.id, event.object);
      break;
    }
    case "object_destroyed": {
      destroyObject(scene, event.id);
      break;
    }
    case "object_moved": {
      updateObjectTarget(scene, event.id, {
        position: event.position,
        movement: event.movement,
      });
      break;
    }
    case "object_possession_changed": {
      updateObjectTarget(scene, event.id, { possession: event.possession });
      break;
    }
    case "grid_config_changed": {
      scene.grid.apply(event.gridConfig);
      break;
    }
  }
};

/** Apply a full server scene state: prune missing objects and target the rest. */
const applyServerState = (
  scene: ClientScene,
  state: ServerSceneState,
): void => {
  scene.grid.apply(state.gridConfig);

  for (const [id, object] of scene.objects) {
    if (!state.objects[id]) {
      object.destroy({ children: true });
    }
  }

  for (const [id, serverObject] of Object.entries(state.objects)) {
    const object = scene.objects.get(id);
    if (object) {
      object.applyServerUpdate({
        position: serverObject.position,
        movement: "keyboard",
        possession: serverObject.possession,
      });
    } else {
      createObject(scene, id, serverObject);
    }
  }
};

/** Create a client object for a server object, unless it already exists. */
const createObject = (
  scene: ClientScene,
  id: string,
  serverObject: SceneObject,
): void => {
  if (scene.objects.has(id)) return;

  const object = new ClientSceneObject(
    scene,
    id,
    new Point(serverObject.position.x, serverObject.position.y),
    serverObject.imagePath,
  );

  object.applyServerUpdate({
    position: serverObject.position,
    movement: "keyboard",
    possession: serverObject.possession,
  });

  scene.app.stage.addChild(object);
};

/** Destroy the client object with the given id, if present. */
const destroyObject = (scene: ClientScene, id: string): void => {
  const object = scene.objects.get(id);
  if (object) {
    object.destroy({ children: true });
  }
};

/** Push an update to an object, if it exists. */
const updateObjectTarget = (
  scene: ClientScene,
  id: string,
  update: ServerObjectUpdate,
): void => {
  const object = scene.objects.get(id);
  if (!object) return;
  object.applyServerUpdate(update);
};

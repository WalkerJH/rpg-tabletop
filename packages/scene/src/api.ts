import type { ServerEventSource } from "@repo/network";
import type {
  ClientSceneEvent,
  GridConfig,
  ServerSceneEvent,
} from "@repo/sharedTypes";
import { defaultGridConfig } from "./constants.js";
import { applyServerSceneEvent } from "./networking/applyServerEvents.js";
import { SceneManager } from "./sceneManager.js";

let sceneManager: SceneManager | null = null;
let connection: ServerEventSource<ServerSceneEvent, ClientSceneEvent> | null =
  null;
let unsubscribeEvents: (() => void) | null = null;

/** Options for initializing the scene. */
export type SceneInitOptions = {
  /**
   * Connection to the server that supplies scene events. The connection is
   * owned by the caller, which is responsible for connecting and cleaning it
   * up; the scene only subscribes to it.
   */
  connection: ServerEventSource<ServerSceneEvent, ClientSceneEvent>;
};

/** Commands that can be used by consumers to update the scene. */
export const sceneCommands = {
  /** Initialize the Pixi scene and the networked update logic. */
  initScene: async (element: HTMLElement, options: SceneInitOptions) => {
    if (sceneManager || unsubscribeEvents) {
      throw new Error("Scene is already initialized");
    }

    connection = options.connection;
    sceneManager = new SceneManager(connection);
    const scene = await sceneManager.init(element);

    unsubscribeEvents = connection.onEvent((event) =>
      applyServerSceneEvent(scene, event),
    );
    connection.markReady();
  },
  /** Create a new object in the scene at the given client position. */
  createSceneObject: (imagePath: string, clientX: number, clientY: number) =>
    sceneManager?.createSceneObject(imagePath, clientX, clientY),
  /** Apply a grid configuration update to the scene. */
  setGridConfig: (gridConfig: GridConfig) =>
    sceneManager?.setGridConfig(gridConfig),
  /** Tear down the update handler, then the scene. */
  cleanUpScene: () => {
    unsubscribeEvents?.();
    unsubscribeEvents = null;
    sceneManager?.cleanUpScene();
    sceneManager = null;
    connection = null;
  },
};

/** Getters for scene data. */
export const sceneSnapshots = {
  /** Snapshot of the scene's current grid configuration. */
  getGridConfig: () => sceneManager?.getGridConfig() ?? defaultGridConfig,
  /** Snapshot of the current server connection status. */
  getConnectionStatus: () => connection?.getStatus() ?? "closed",
};

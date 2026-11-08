import type { GridConfig } from "@repo/sharedTypes";
import { defaultGridConfig } from "./constants.js";
import { applyServerEvent } from "./networking/applyServerEvents.js";
import { ClientWebsocketManager } from "./networking/clientWebsocketManager.js";
import { SceneManager } from "./sceneManager.js";

let sceneManager: SceneManager | null = null;
let websocketManager: ClientWebsocketManager | null = null;
let unsubscribeEvents: (() => void) | null = null;

/** Options for initializing the scene. */
export type SceneInitOptions = {
  /** WebSocket URL of the scene server; defaults to `networking.defaultServerUrl`. */
  serverUrl?: string;
};

/** Commands that can be used by consumers to update the scene. */
export const sceneCommands = {
  /** Initialize the Pixi scene and the networked update logic. */
  initScene: async (element: HTMLElement, options: SceneInitOptions = {}) => {
    if (sceneManager || websocketManager || unsubscribeEvents) {
      throw new Error("Scene is already initialized");
    }

    websocketManager = new ClientWebsocketManager(options.serverUrl);
    websocketManager.connect();

    sceneManager = new SceneManager(websocketManager);
    const scene = await sceneManager.init(element);

    unsubscribeEvents = websocketManager.onEvent((event) =>
      applyServerEvent(scene, event),
    );
  },
  /** Create a new object in the scene at the given client position. */
  createSceneObject: (imagePath: string, clientX: number, clientY: number) =>
    sceneManager?.createSceneObject(imagePath, clientX, clientY),
  /** Apply a grid configuration update to the scene. */
  setGridConfig: (gridConfig: GridConfig) =>
    sceneManager?.setGridConfig(gridConfig),
  /** Tear down the update handler, the network connection, then the scene. */
  cleanUpScene: () => {
    unsubscribeEvents?.();
    unsubscribeEvents = null;
    websocketManager?.cleanUp();
    websocketManager = null;
    sceneManager?.cleanUpScene();
    sceneManager = null;
  },
};

/** Getters for scene data. */
export const sceneSnapshots = {
  /** Snapshot of the scene's current grid configuration. */
  getGridConfig: () => sceneManager?.getGridConfig() ?? defaultGridConfig,
  /** Snapshot of the current server connection status. */
  getConnectionStatus: () => websocketManager?.getStatus() ?? "closed",
};

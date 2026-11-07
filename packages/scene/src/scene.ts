import type { GridConfig } from "@repo/sharedTypes";
import { ClientNetworkManager } from "./clientNetworkManager.js";
import { defaultGridConfig } from "./constants.js";
import { SceneManager } from "./sceneManager.js";
import { SceneReconciler } from "./sceneReconciler.js";
import { ServerUpdateHandler } from "./serverUpdateHandler.js";

let sceneManager: SceneManager | null = null;
let networkManager: ClientNetworkManager | null = null;
let updateHandler: ServerUpdateHandler | null = null;

/** Options for initializing the scene. */
export type SceneInitOptions = {
  /** WebSocket URL of the scene server; defaults to `networking.defaultServerUrl`. */
  serverUrl?: string;
};

/** Commands that can be used by consumers to update the scene. */
export const sceneCommands = {
  /**
   * Initialize the Pixi scene and the networked update logic.
   */
  initScene: async (element: HTMLElement, options: SceneInitOptions = {}) => {
    if (sceneManager || networkManager || updateHandler) {
      throw new Error("Scene is already initialized");
    }

    networkManager = new ClientNetworkManager(options.serverUrl);
    networkManager.connect();

    sceneManager = new SceneManager(networkManager);

    const scene = await sceneManager.init(element);

    const reconciler = new SceneReconciler(scene);
    updateHandler = new ServerUpdateHandler(
      networkManager,
      reconciler,
      scene.app.ticker,
    );
    updateHandler.init();
  },
  /** Create a new object in the scene at the given client position. */
  createSceneObject: (imagePath: string, clientX: number, clientY: number) =>
    sceneManager?.createSceneObject(imagePath, clientX, clientY),
  /** Apply a grid configuration update to the scene. */
  setGridConfig: (gridConfig: GridConfig) =>
    sceneManager?.setGridConfig(gridConfig),
  /** Tear down the update handler, the network connection, then the scene. */
  cleanUpScene: () => {
    updateHandler?.cleanUp();
    updateHandler = null;
    networkManager?.cleanUp();
    networkManager = null;
    sceneManager?.cleanUpScene();
    sceneManager = null;
  },
};

/** Getters for scene data. */
export const sceneSnapshots = {
  /** Snapshot of the scene's current grid configuration. */
  getGridConfig: () => sceneManager?.getGridConfig() ?? defaultGridConfig,
  /** Snapshot of the current server connection status. */
  getConnectionStatus: () => networkManager?.getStatus() ?? "closed",
};

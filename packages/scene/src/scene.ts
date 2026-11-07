import type { GridConfig } from "@repo/sharedTypes";
import { PubSub, snapToGrid } from "@repo/utils";
import { toSimplePoint } from "@repo/validation";
import { type Application, Assets, Point, type Texture } from "pixi.js";
import { Camera } from "./camera.js";
import { ClientNetworkManager } from "./clientNetworkManager.js";
import { ClientSceneObject } from "./clientSceneObject.js";
import {
  defaultGridConfig,
  imageAssetPaths,
  sceneRendering,
} from "./constants.js";
import { createApplication } from "./createApplication.js";
import { Grid } from "./grid.js";
import { Keyboard } from "./input/keyboard.js";
import { Mouse } from "./input/mouse.js";
import { ServerUpdateHandler } from "./serverUpdateHandler.js";

export * from "./constants.js";

/** Tabletop scene interface for sharing data internally across the scene package. */
export type ClientScene = {
  /** Pixi application. */
  app: Application;
  input: {
    /** Mouse input interface. */
    mouse: Mouse;
    /** Keyboard input interface. */
    keyboard: Keyboard<"up" | "left" | "down" | "right" | "delete">;
  };
  /** Networking manager for interacting with the server. */
  networking: ClientNetworkManager;
  /** Camera manager. */
  camera: Camera;
  /** Loaded image assets that can be rendered in the scene. */
  imageAssets: Record<string, Texture>;
  /** Objects within the scene. */
  objects: Map<string, ClientSceneObject>;
  /** Container rendering the current grid type. Also stores the grid config. */
  grid: Grid;
};

/** Events the scene publishes that consumers can subscribe to. */
export type SceneEvents = {
  gridConfigChanged: GridConfig;
  objectCreated: string;
};

let scene: ClientScene | null = null;
let cleanUpApplication: (() => void) | null = null;
let serverUpdateHandler: ServerUpdateHandler | null = null;

const initScene = async (element: HTMLElement) => {
  if (scene) {
    throw new Error("Scene is already initialized");
  }

  const { app, cleanUp } = await createApplication(element);
  cleanUpApplication = cleanUp;

  const mouse = new Mouse(app);
  const keyboard = new Keyboard({
    up: ["ArrowUp", "w"],
    left: ["ArrowLeft", "a"],
    down: ["ArrowDown", "s"],
    right: ["ArrowRight", "d"],
    delete: ["Delete", "Backspace"],
  });

  const imageAssets = (await Assets.load(
    Object.values(imageAssetPaths),
  )) as Record<string, Texture>;

  const networking = new ClientNetworkManager();

  const camera = new Camera(app);

  const objects = new Map<string, ClientSceneObject>();

  const grid = new Grid(defaultGridConfig);

  scene = {
    app,
    input: {
      mouse,
      keyboard,
    },
    networking,
    camera,
    imageAssets,
    objects,
    grid,
  };

  app.stage.addChild(scene.grid);

  serverUpdateHandler = new ServerUpdateHandler(scene);

  return scene;
};

const createSceneObject = (
  imagePath: string,
  clientX: number,
  clientY: number,
) => {
  if (!scene) return;

  const canvasRect = scene.app.canvas.getBoundingClientRect();
  const stagePosition = scene.app.stage.toLocal(
    new Point(clientX - canvasRect.left, clientY - canvasRect.top),
  );

  const snappedPosition = scene.grid.toStageSpace(
    snapToGrid(
      scene.grid.config.gridType,
      scene.grid.toGridSpace(stagePosition),
      sceneRendering.gridSpaceSize,
    ),
  );

  const id = crypto.randomUUID();

  scene.app.stage.addChild(
    new ClientSceneObject(scene, id, snappedPosition, imagePath),
  );

  scene.networking.sendMessage({
    type: "create",
    id,
    object: {
      position: toSimplePoint(snappedPosition),
      imagePath,
      possession: "idle",
    },
  });

  sceneEvents.emit("objectCreated", id);
};

const applyGridConfig = (gridConfig: GridConfig): boolean => {
  if (!scene?.grid.setConfig(gridConfig)) return false;

  sceneEvents.emit("gridConfigChanged", scene.grid.config);
  return true;
};

const setGridConfig = (gridConfig: GridConfig) => {
  if (!scene) return;
  if (!applyGridConfig(gridConfig)) return;

  scene.networking.sendMessage({
    type: "grid_config_change",
    gridConfig,
  });
};

const getGridConfig = (): GridConfig => {
  return scene?.grid.config ?? defaultGridConfig;
};

const cleanUpScene = () => {
  if (!scene) return;

  scene.input.mouse.cleanUp();
  scene.input.keyboard.cleanUp();
  scene.camera.cleanUp();
  scene.networking.cleanUp();
  serverUpdateHandler?.cleanUp();
  serverUpdateHandler = null;

  cleanUpApplication?.();
  cleanUpApplication = null;

  scene.app.canvas.remove();
  scene.app.destroy(true, { children: true, texture: true });

  scene = null;
};

/**
 * Pub/Sub emitter for outgoing scene events.
 */
export const sceneEvents = new PubSub<SceneEvents>();

/**
 * Commands that can be used by consumers to update the scene.
 */
export const sceneCommands = {
  /**
   * Initialize the Pixi scene.
   */
  initScene,
  /**
   * Apply an update to the scene's grid configuration.
   */
  createSceneObject,
  /**
   * Apply a grid configuration update to the scene.
   */
  setGridConfig,
  /**
   * Tear down the client-side scene setup.
   */
  cleanUpScene,
};

/**
 * Getters for scene data.
 */
export const sceneSnapshots = {
  /**
   * Snapshot for the UI layer of the scene's current grid configuration.
   */
  getGridConfig,
};

/**
 * Update functions for use within the scene package,
 * but not by external consumers.
 */
export const sceneInternalUpdates = {
  applyGridConfig,
};

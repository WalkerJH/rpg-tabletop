import type { GridConfig } from "@repo/sharedTypes";
import { snapToGrid } from "@repo/utils";
import { toSimplePoint } from "@repo/validation";
import {
  type Application,
  Assets,
  type FederatedPointerEvent,
  Point,
  type Texture,
} from "pixi.js";
import { applyGridConfig } from "./applyGridConfig.js";
import { Camera } from "./camera.js";
import { ClientNetworkManager } from "./clientNetworkManager.js";
import { ClientSceneObject } from "./clientSceneObject.js";
import {
  defaultGridConfig,
  imageAssetPaths,
  sceneRendering,
} from "./constants.js";
import { createApplication } from "./createApplication.js";
import { sceneEvents } from "./events.js";
import { Grid } from "./grid.js";
import { Keyboard } from "./input/keyboard.js";
import { Mouse } from "./input/mouse.js";
import { ServerUpdateHandler } from "./serverUpdateHandler.js";

export * from "./constants.js";
export * from "./events.js";

/** Global tabletop scene interface */
export type ClientScene = {
  /** Pixi application */
  app: Application;
  input: {
    /** Mouse input interface */
    mouse: Mouse;
    /** Keyboard input interface */
    keyboard: Keyboard<"up" | "left" | "down" | "right" | "delete">;
  };
  /** Networking manager for interacting with the server */
  networking: ClientNetworkManager;
  /** Camera manager */
  camera: Camera;
  /** Loaded image assets that can be rendered in the scene */
  imageAssets: Record<string, Texture>;
  /** Objects within the scene */
  objects: Map<string, ClientSceneObject>;
  /** Container rendering the current grid type. Also stores the grid config */
  grid: Grid;
};

let scene: ClientScene | null = null;
let cleanUpApplication: (() => void) | null = null;
let serverUpdateHandler: ServerUpdateHandler | null = null;
let handleStagePointerDown: ((event: FederatedPointerEvent) => void) | null =
  null;

export const initScene = async (element: HTMLElement) => {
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

/**
 * Command from the UI layer: create a new scene object at the grid cell under
 * the given browser (client) coordinates.
 */
export const createSceneObject = (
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

/**
 * Command from the UI layer: apply a new grid configuration to the scene and
 * sync it to the server.
 */
export const setGridConfig = (gridConfig: GridConfig) => {
  if (!scene) return;
  if (!applyGridConfig(scene, gridConfig)) return;

  scene.networking.sendMessage({
    type: "grid_config_change",
    gridConfig,
  });
};

/**
 * Snapshot for the UI layer of the scene's current grid configuration.
 */
export const getGridConfig = (): GridConfig =>
  scene?.grid.config ?? defaultGridConfig;

export const cleanUpScene = () => {
  if (!scene) return;

  if (handleStagePointerDown) {
    scene.app.stage.off("pointerdown", handleStagePointerDown);
    handleStagePointerDown = null;
  }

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

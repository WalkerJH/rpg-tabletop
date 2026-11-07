import type { GridConfig } from "@repo/sharedTypes";
import { snapToGrid } from "@repo/utils";
import { toSimplePoint } from "@repo/validation";
import {
  Application,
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
let hostElement: HTMLElement | null = null;
let serverUpdateHandler: ServerUpdateHandler | null = null;
let handleContextMenu: ((e: MouseEvent) => void) | null = null;
let handleStagePointerDown: ((event: FederatedPointerEvent) => void) | null =
  null;

const createObject = (id: string, position: Point, imagePath: string) => {
  if (!scene) return;

  scene.app.stage.addChild(
    new ClientSceneObject(scene, id, position, imagePath),
  );

  scene.networking.sendMessage({
    type: "create",
    id,
    object: {
      position: toSimplePoint(position),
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

  createObject(crypto.randomUUID(), snappedPosition, imagePath);
};

export const initScene = async (element: HTMLElement) => {
  if (scene) {
    throw new Error("Scene is already initialized");
  }

  hostElement = element;

  handleContextMenu = (e) => {
    e.preventDefault();
  };
  element.addEventListener("contextmenu", handleContextMenu);

  const app = new Application();
  await app.init({
    background: "black",
    antialias: true,
    resizeTo: element,
  });
  element.appendChild(app.canvas);
  app.stage.eventMode = "static";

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

  scene = {
    app,
    input: {
      mouse,
      keyboard,
    },
    networking,
    camera,
    imageAssets,
    objects: new Map<string, ClientSceneObject>(),
    grid: new Grid(defaultGridConfig),
  };

  app.stage.addChild(scene.grid);

  serverUpdateHandler = new ServerUpdateHandler(scene);

  return scene;
};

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

  if (hostElement && handleContextMenu) {
    hostElement.removeEventListener("contextmenu", handleContextMenu);
    handleContextMenu = null;
  }

  scene.app.canvas.remove();
  scene.app.destroy(true, { children: true, texture: true });

  scene = null;
  hostElement = null;
};

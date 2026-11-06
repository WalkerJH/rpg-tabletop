import { type GridConfig, toSimplePoint } from "@repo/sharedTypes";
import { snapToSquareGrid } from "@repo/utils";
import {
  Application,
  Assets,
  Container,
  type FederatedPointerEvent,
  type Point,
  type Texture,
} from "pixi.js";
import { Camera } from "./camera.js";
import { ClientNetworkManager } from "./clientNetworkManager.js";
import { ClientSceneObject } from "./clientSceneObject.js";
import {
  defaultGridConfig,
  imageAssetPaths,
  sceneRendering,
} from "./constants.js";
import { sceneEvents } from "./events.js";
import { applyGridConfig, createGrid } from "./gridManager.js";
import { Keyboard } from "./input/keyboard.js";
import { Mouse } from "./input/mouse.js";
import { ServerUpdateHandler } from "./serverUpdateHandler.js";

export * from "./constants.js";
export * from "./events.js";

export type ClientScene = {
  app: Application;
  input: {
    mouse: Mouse;
    keyboard: Keyboard<"up" | "left" | "down" | "right" | "delete">;
  };
  networking: ClientNetworkManager;
  camera: Camera;
  imageAssets: Record<string, Texture>;
  objects: Map<string, ClientSceneObject>;
  gridConfig: GridConfig;
  /** The container rendering the current grid type. */
  grid: Container;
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
      posession: "idle",
    },
  });

  sceneEvents.emit("objectCreated", id);
};

/**
 * Command from the UI layer: apply a new grid configuration to the scene and
 * sync it to the server. Safe to call at any point in the scene lifecycle; it
 * is a no-op before initialization, after clean-up, and when the config is
 * unchanged.
 */
export const setGridConfig = (gridConfig: GridConfig) => {
  if (!scene) return;
  if (!applyGridConfig(scene, gridConfig)) return;

  scene.networking.sendMessage({
    type: "grid_config_change",
    gridConfig,
  });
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
    gridConfig: defaultGridConfig,
    // Placeholder; the grid classes need a fully constructed scene, so the
    // real grid container is created right below.
    grid: new Container(),
  };

  scene.grid = createGrid(scene);
  app.stage.addChild(scene.grid);

  // TODO: remove once drag-and-drop to add scene elements is implemented
  mouse.addOnClickListener((event) => {
    if (event.button === 2) {
      const localPosition = event.getLocalPosition(app.stage);
      createObject(
        crypto.randomUUID(),
        snapToSquareGrid(localPosition, sceneRendering.gridSpaceSize),
        imageAssetPaths.person,
      );
    }
  });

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

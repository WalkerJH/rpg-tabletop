import { toSimplePoint } from "@repo/sharedTypes";
import { snapToSquareGrid } from "@repo/utils";
import {
  Application,
  Assets,
  type FederatedPointerEvent,
  type Point,
  type Texture,
} from "pixi.js";
import { Camera } from "./camera.js";
import { ClientNetworkManager } from "./clientNetworkManager.js";
import { ClientSceneObject } from "./clientSceneObject.js";
import { imageAssetPaths, sceneRendering } from "./constants.js";
import { Keyboard } from "./input/keyboard.js";
import { Mouse } from "./input/mouse.js";
import { ServerUpdateHandler } from "./serverUpdateHandler.js";
import { SquareGrid } from "./squareGrid.js";

export * from "./constants.js";

export type ClientScene = Awaited<ReturnType<typeof initScene>>;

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
  app.ticker.maxFPS = sceneRendering.maxFPS;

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

  const gridWidth =
    sceneRendering.gridSpaceSize * sceneRendering.defaultGridCols;
  const gridHeight =
    sceneRendering.gridSpaceSize * sceneRendering.defaultGridRows;
  const camera = new Camera(app, gridWidth, gridHeight);
  camera.resetView();

  const clientScene = {
    app,
    input: {
      mouse,
      keyboard,
    },
    networking,
    camera,
    imageAssets,
    objects: new Map<string, ClientSceneObject>(),
  };

  scene = clientScene;

  app.stage.addChild(
    new SquareGrid(sceneRendering.gridSpaceSize, gridWidth, gridHeight),
  );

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

  serverUpdateHandler = new ServerUpdateHandler(clientScene);

  return clientScene;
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

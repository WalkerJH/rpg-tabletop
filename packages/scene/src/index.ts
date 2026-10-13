import { snapToSquareGrid } from "@repo/utils";
import {
  Application,
  Assets,
  type FederatedPointerEvent,
  type Point,
  type Texture,
} from "pixi.js";
import { ClientSceneObject } from "./clientSceneObject.js";
import { imageAssetPaths, sceneRendering } from "./constants.js";
import { Keyboard } from "./input/keyboard.js";
import { Mouse } from "./input/mouse.js";
import { SquareGrid } from "./squareGrid.js";

export type ClientScene = {
  input: {
    mouse: Mouse;
    keyboard: Keyboard;
  };
  app: Application;
  imageAssets: Record<string, Texture>;
};

export const gridSpaceSize = sceneRendering.gridSize;
export const gridWidth = gridSpaceSize * 10;
export const gridHeight = gridSpaceSize * 10;

let scene: ClientScene | null = null;
let hostElement: HTMLElement | null = null;
let handleContextMenu: ((e: MouseEvent) => void) | null = null;
let handleStagePointerDown: ((event: FederatedPointerEvent) => void) | null =
  null;

const createObject = (id: string, position: Point, imagePath: string) => {
  if (!scene) return;

  scene.app.stage.addChild(
    new ClientSceneObject(scene, id, position, imagePath),
  );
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
  app.stage.hitArea = app.screen;
  app.ticker.maxFPS = 60;

  const mouse = new Mouse(app);
  const keyboard = new Keyboard({
    up: ["ArrowUp", "w"],
    left: ["ArrowLeft", "a"],
    down: ["ArrowDown", "s"],
    right: ["ArrowRight", "d"],
    delete: ["Delete"],
  });

  const imageAssets = (await Assets.load(
    Object.values(imageAssetPaths),
  )) as Record<string, Texture>;

  const ws = new WebSocket("ws://localhost:8080");
  ws.onopen = () => console.log("WebSocket connected");
  ws.onmessage = (e) => console.log("WebSocket message:", e.data);

  scene = {
    app,
    input: {
      mouse,
      keyboard,
    },
    imageAssets,
  };

  app.stage.addChild(new SquareGrid(gridSpaceSize, gridWidth, gridHeight));

  handleStagePointerDown = (event) => {
    if (event.button === 2) {
      const localPosition = event.getLocalPosition(app.stage);
      createObject(
        crypto.randomUUID(),
        snapToSquareGrid(localPosition, gridSpaceSize),
        imageAssetPaths.person,
      );
    }
  };
  app.stage.on("pointerdown", handleStagePointerDown);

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

  if (hostElement && handleContextMenu) {
    hostElement.removeEventListener("contextmenu", handleContextMenu);
    handleContextMenu = null;
  }

  scene.app.canvas.remove();
  scene.app.destroy(true, { children: true, texture: true });

  scene = null;
  hostElement = null;
};

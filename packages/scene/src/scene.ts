import type { GridConfig } from "@repo/sharedTypes";
import { SceneState } from "./sceneState.js";

const sceneState = new SceneState();

/** Commands that can be used by consumers to update the scene. */
export const sceneCommands = {
  /** Initialize the Pixi scene. */
  initScene: (element: HTMLElement) => sceneState.initScene(element),
  /** Create a new scene object at the given client position. */
  createSceneObject: (imagePath: string, clientX: number, clientY: number) =>
    sceneState.createSceneObject(imagePath, clientX, clientY),
  /** Apply a grid configuration update to the scene. */
  setGridConfig: (gridConfig: GridConfig) =>
    sceneState.setGridConfig(gridConfig),
  /** Tear down the client-side scene setup. */
  cleanUpScene: () => sceneState.cleanUpScene(),
};

/** Getters for scene data. */
export const sceneSnapshots = {
  /** Snapshot for the UI layer of the scene's current grid configuration. */
  getGridConfig: () => sceneState.getGridConfig(),
};

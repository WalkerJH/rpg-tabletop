import type { GridConfig } from "@repo/sharedTypes";

/** Constants related to client/server network communication */
export const networking = {
  objectDragUpdateInterval: 100,
};

/** Constants related to client-side scene rendering and animation */
export const sceneRendering = {
  gridSpaceSize: 100,
  defaultGridRows: 10,
  defaultGridCols: 10,
  /** Keyboard movement speed in pixels per second. */
  moveSpeed: 600,
  /**
   * Time a remote object takes to catch up to a single drag update, in ms.
   * Kept in sync with the drag update interval so remote motion looks continuous
   * rather than stop-and-go.
   */
  dragCatchUpMs: networking.objectDragUpdateInterval,
  /** Upper bound for drag catch-up speed, in pixels per second. */
  dragMaxSpeed: 3000,
  dragSizeAnimationAmt: 0.08,
  dragSizeAnimationDur: 60,
  maxFPS: 60,
};

/** The default grid configuration on first load */
export const defaultGridConfig: GridConfig = {
  gridType: "square",
  numRows: 10,
  numCols: 10,
};

/** Asset paths for scene elements */
const imageAssetsBasePath = "sceneImageAssets";
export const imageAssetPaths = {
  person: `${imageAssetsBasePath}/person.svg`,
  circle: `${imageAssetsBasePath}/circle.svg`,
  circleSmall: `${imageAssetsBasePath}/circle-small.svg`,
};

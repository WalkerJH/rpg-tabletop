/** Constants related to scene rendering and animation */
export const sceneRendering = {
  gridSpaceSize: 100,
  defaultGridRows: 10,
  defaultGridCols: 10,
  moveSpeed: 10,
  dragSizeAnimationAmt: 0.08,
  dragSizeAnimationDur: 60,
  maxFPS: 60,
};

/** Asset paths for scene elements */
const imageAssetsBasePath = "sceneImageAssets";
export const imageAssetPaths = {
  person: `${imageAssetsBasePath}/person.svg`,
  circle: `${imageAssetsBasePath}/circle.svg`,
  circleSmall: `${imageAssetsBasePath}/circle-small.svg`,
};

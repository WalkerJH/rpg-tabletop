import { type GridConfig, sanitizeGridConfig } from "@repo/sharedTypes";
import type { Container } from "pixi.js";
import { sceneEvents } from "./events.js";
import { HexGrid } from "./hexGrid.js";
import type { ClientScene } from "./index.js";
import { SquareGrid } from "./squareGrid.js";

export const createGrid = (scene: ClientScene): Container =>
  scene.gridConfig.gridType === "square"
    ? new SquareGrid(scene)
    : new HexGrid(scene);

/**
 * Apply a grid configuration to the scene, rebuilding the grid container.
 * Shared by local UI commands and server updates so both paths behave
 * identically. Returns true when the scene state changed; equal configurations
 * are ignored so repeated events are idempotent.
 */
export const applyGridConfig = (
  scene: ClientScene,
  gridConfig: GridConfig,
): boolean => {
  const nextConfig = sanitizeGridConfig(gridConfig);
  const current = scene.gridConfig;
  if (
    current.gridType === nextConfig.gridType &&
    current.numRows === nextConfig.numRows &&
    current.numCols === nextConfig.numCols
  ) {
    return false;
  }

  scene.gridConfig = nextConfig;

  const oldGrid = scene.grid;
  scene.grid = createGrid(scene);
  // Keep the grid at the bottom of the display list, below scene objects.
  scene.app.stage.addChildAt(scene.grid, 0);
  oldGrid.destroy({ children: true });

  sceneEvents.emit("gridConfigChanged", nextConfig);
  return true;
};

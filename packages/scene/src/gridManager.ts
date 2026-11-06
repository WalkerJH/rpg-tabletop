import type { GridConfig } from "@repo/sharedTypes";
import { sceneEvents } from "./events.js";
import type { ClientScene } from "./index.js";

/**
 * Apply a grid configuration to the scene. Shared by local UI commands and
 * server updates so both paths behave identically. Returns true when the
 * scene state changed; equal configurations are ignored so repeated events
 * are idempotent.
 */
export const applyGridConfig = (
  scene: ClientScene,
  gridConfig: GridConfig,
): boolean => {
  if (!scene.grid.setConfig(gridConfig)) return false;

  sceneEvents.emit("gridConfigChanged", scene.grid.config);
  return true;
};

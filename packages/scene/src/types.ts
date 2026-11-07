import type {
  GridConfig,
  MovementKind,
  Possession,
  SimplePoint,
} from "@repo/sharedTypes";
import type { Application, Texture } from "pixi.js";
import type { Camera } from "./camera.js";
import type { ClientNetworkManager } from "./clientNetworkManager.js";
import type { ClientSceneObject } from "./clientSceneObject.js";
import type { Grid } from "./grid.js";
import type { Keyboard } from "./input/keyboard.js";
import type { Mouse } from "./input/mouse.js";

/** Tabletop scene interface for sharing data internally across the scene package. */
export type ClientScene = {
  /** Pixi application. */
  app: Application;
  input: {
    /** Mouse input interface. */
    mouse: Mouse;
    /** Keyboard input interface. */
    keyboard: Keyboard<"up" | "left" | "down" | "right" | "delete">;
  };
  /** Networking manager for interacting with the server. */
  networking: ClientNetworkManager;
  /** Camera manager. */
  camera: Camera;
  /** Loaded image assets that can be rendered in the scene. */
  imageAssets: Record<string, Texture>;
  /** Objects within the scene. */
  objects: Map<string, ClientSceneObject>;
  /** Grid domain: renderer, active config, and the single mutation path. */
  grid: {
    /** Pixi container rendering the current grid type. */
    renderer: Grid;
    /** Active (sanitized) grid configuration. */
    readonly config: GridConfig;
    /**
     * Apply a grid configuration update to the scene.
     * Returns whether scene state changed; equal configurations are ignored.
     */
    updateConfig: (gridConfig: GridConfig) => boolean;
  };
};

/** Events the scene publishes that consumers can subscribe to. */
export type SceneEvents = {
  gridConfigChanged: GridConfig;
  objectCreated: string;
};

/** Object state update from the server. */
export type ObjectServerTarget = {
  position?: SimplePoint;
  movement?: MovementKind;
  possession?: Possession;
};

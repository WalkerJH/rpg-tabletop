import type {
  ClientSceneEvent,
  GridConfig,
  MovementKind,
  Possession,
  ServerEvent,
  SimplePoint,
} from "@repo/sharedTypes";
import type { Application, Texture } from "pixi.js";
import type { Camera } from "./camera.js";
import type { ClientSceneObject } from "./clientSceneObject.js";
import type { Grid } from "./grid/grid.js";
import type { Keyboard } from "./input/keyboard.js";
import type { Mouse } from "./input/mouse.js";
import type { SelectionManager } from "./selection/selectionManager.js";

/** Connection state of the link to the server. */
export type ConnectionStatus = "connecting" | "open" | "closed";

/**
 * Interface for communicating with the server
 */
export type ServerEventSource = {
  /** Subscribe to validated server events. Returns an unsubscribe function. */
  onEvent(listener: (event: ServerEvent) => void): () => void;
  /** Subscribe to connection status changes. Returns an unsubscribe function. */
  onStatusChange(listener: (status: ConnectionStatus) => void): () => void;
  /**
   * Send a client event. While the connection is not open, messages are
   * held in the outbox and flushed once it opens.
   */
  send(event: ClientSceneEvent): void;
  /** Client identifier assigned by the server, or null before the welcome. */
  getClientId(): string | null;
};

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
  /** Networking source for interacting with the server. */
  networking: ServerEventSource;
  /** Camera manager. */
  camera: Camera;
  /** Loaded image assets that can be rendered in the scene. */
  imageAssets: Record<string, Texture>;
  /** Objects within the scene. */
  objects: Map<string, ClientSceneObject>;
  /** Grid domain: renderer, active config, and the single mutation path. */
  grid: Grid;
  /** Rectangular drag-to-select and group-drag coordination. */
  selection: SelectionManager;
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

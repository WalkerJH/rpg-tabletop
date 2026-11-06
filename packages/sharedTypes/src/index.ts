export type User = {
  id: string;
  name?: string;
};

export type HexGridType = "hexFlat" | "hexPointy";

export type GridType = "square" | HexGridType;

export type GridConfig = {
  gridType: GridType;
  numRows: number;
  numCols: number;
};

const GRID_TYPES: readonly GridType[] = ["square", "hexFlat", "hexPointy"];

const MIN_GRID_DIMENSION = 1;
const MAX_GRID_DIMENSION = 200;

const sanitizeGridDimension = (value: unknown): number => {
  const parsed = Math.floor(Number(value));
  if (!Number.isFinite(parsed)) return MIN_GRID_DIMENSION;
  return Math.min(MAX_GRID_DIMENSION, Math.max(MIN_GRID_DIMENSION, parsed));
};

/**
 * Coerce untrusted grid config data (e.g. received over the network) into a
 * valid GridConfig, falling back to safe defaults for invalid fields.
 */
export const sanitizeGridConfig = (value: unknown): GridConfig => {
  const raw = (value ?? {}) as Partial<GridConfig>;
  return {
    gridType: GRID_TYPES.includes(raw.gridType as GridType)
      ? (raw.gridType as GridType)
      : "square",
    numRows: sanitizeGridDimension(raw.numRows),
    numCols: sanitizeGridDimension(raw.numCols),
  };
};

export type SimplePoint = {
  x: number;
  y: number;
};

export const toSimplePoint = (point: {
  x: number;
  y: number;
}): SimplePoint => ({ x: point.x, y: point.y });

/** Server-side an object is either idle or owned by a specific client. */
export type Posession = "idle" | { clientId: string };

export const isIdlePosession = (posession: Posession): posession is "idle" =>
  posession === "idle";

export const getPosessionClientId = (
  posession: Posession,
): string | undefined =>
  typeof posession === "object" ? posession.clientId : undefined;

/**
 * Why an object's position changed. Determines how remote clients animate
 * toward it: keyboard moves use a fixed speed, drags use a catch-up speed.
 */
export type MovementKind = "keyboard" | "drag";

export type SceneObject = {
  position: SimplePoint;
  imagePath: string;
  posession: Posession;
};

export type ServerSceneState = {
  objects: Record<string, SceneObject>;
  gridConfig: GridConfig;
  users: Record<string, User>;
  /**
   * Monotonic sequence numbers per object. Used by clients to discard stale
   * updates that may arrive out of order due to network jitter.
   */
  objectSequences: Record<string, number>;
};

export type ServerEvent =
  | WelcomeEvent
  | SyncEvent
  | ObjectCreatedEvent
  | ObjectDestroyedEvent
  | ObjectMovedEvent
  | ObjectPossessionChangedEvent
  | GridConfigChangedEvent;

export type WelcomeEvent = {
  type: "welcome";
  clientId: string;
  state: ServerSceneState;
};

export type SyncEvent = {
  type: "sync";
  state: ServerSceneState;
};

export type ObjectCreatedEvent = {
  type: "object_created";
  /** Monotonic sequence number for this object. */
  sequence: number;
  id: string;
  object: SceneObject;
};

export type ObjectDestroyedEvent = {
  type: "object_destroyed";
  /** Monotonic sequence number for this object. */
  sequence: number;
  id: string;
};

export type ObjectMovedEvent = {
  type: "object_moved";
  /** Monotonic sequence number for this object. */
  sequence: number;
  id: string;
  position: SimplePoint;
  movement: MovementKind;
};

export type ObjectPossessionChangedEvent = {
  type: "object_possession_changed";
  /** Monotonic sequence number for this object. */
  sequence: number;
  id: string;
  posession: Posession;
};

export type GridConfigChangedEvent = {
  type: "grid_config_changed";
  gridConfig: GridConfig;
};

export type CreateEvent = {
  type: "create";
  id: string;
  object: SceneObject;
};

export type DestroyEvent = {
  type: "destroy";
  id: string;
};

export type ClaimEvent = {
  type: "claim";
  objectId: string;
};

export type RelinquishEvent = {
  type: "relinquish";
  objectId: string;
};

export type DestinationChangeEvent = {
  type: "destination_change";
  objectId: string;
  newDestination: SimplePoint;
  movement: MovementKind;
};

export type ClientSceneEvent =
  | CreateEvent
  | DestroyEvent
  | ClaimEvent
  | RelinquishEvent
  | DestinationChangeEvent
  | GridConfigChangeEvent;

export type GridConfigChangeEvent = {
  type: "grid_config_change";
  gridConfig: GridConfig;
};

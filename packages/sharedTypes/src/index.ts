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
  | ObjectPossessionChangedEvent;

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
  | DestinationChangeEvent;

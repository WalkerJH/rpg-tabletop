export type User = {
  id: string;
  name?: string;
};

export type GridType = "square" | "hexFlat" | "hexPointy";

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

export type Posession = "client" | "server" | "idle";

export type SceneObject = {
  position: SimplePoint;
  imagePath: string;
  posession: Posession;
};

export type ServerSceneState = {
  objects: Record<string, SceneObject>;
  gridConfig: GridConfig;
  users: Record<string, User>;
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
};

export type ClientSceneEvent =
  | CreateEvent
  | DestroyEvent
  | ClaimEvent
  | RelinquishEvent
  | DestinationChangeEvent;

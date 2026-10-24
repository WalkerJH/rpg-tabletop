export type GridType = "square" | "hexFlat" | "hexPointy";

export type GridConfig = {
  gridType: GridType;
  numRows: number;
  numCols: number;
  gridColor: string;
};

export type SimplePoint = {
  x: number;
  y: number;
};

export const toSimplePoint = (point: {
  x: number;
  y: number;
}): SimplePoint => ({ x: point.x, y: point.y });

export type SceneObject = {
  position: SimplePoint;
  imagePath: string;
};

export type Posession = "client" | "server" | "idle";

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

export type SceneEvent = ClaimEvent | RelinquishEvent | DestinationChangeEvent;

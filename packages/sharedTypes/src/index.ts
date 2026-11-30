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

export type Possession = "idle" | { clientId: string };

export type MovementKind = "keyboard" | "drag";

export type SceneObject = {
  position: SimplePoint;
  imagePath: string;
  possession: Possession;
};

export type ServerSceneState = {
  objects: Record<string, SceneObject>;
  gridConfig: GridConfig;
  users: Record<string, User>;
};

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
  id: string;
  object: SceneObject;
};

export type ObjectDestroyedEvent = {
  type: "object_destroyed";
  id: string;
};

export type ObjectMovedEvent = {
  type: "object_moved";
  id: string;
  position: SimplePoint;
  movement: MovementKind;
};

export type ObjectPossessionChangedEvent = {
  type: "object_possession_changed";
  id: string;
  possession: Possession;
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

export type ClientChatEvent = {
  type: "chat";
  content: string;
};

export type ChatEvent = {
  type: "chat";
  id: string;
  content: string;
  senderId: string;
};

export type GridConfigChangeEvent = {
  type: "grid_config_change";
  gridConfig: GridConfig;
};

export type ClientSceneEvent =
  | CreateEvent
  | DestroyEvent
  | ClaimEvent
  | RelinquishEvent
  | DestinationChangeEvent
  | GridConfigChangeEvent
  | ClientChatEvent;

export type ServerEvent =
  | WelcomeEvent
  | SyncEvent
  | ObjectCreatedEvent
  | ObjectDestroyedEvent
  | ObjectMovedEvent
  | ObjectPossessionChangedEvent
  | GridConfigChangedEvent
  | ChatEvent;

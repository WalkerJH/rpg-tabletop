export type SessionUser = {
  id: string;
  username?: string;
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

export type KeyboardMovementDirection = "up" | "down" | "left" | "right";

export type SceneObject = {
  position: SimplePoint;
  imagePath: string;
  possession: Possession;
};

export type ServerSceneState = {
  objects: Record<string, SceneObject>;
  gridConfig: GridConfig;
  users: Record<string, SessionUser>;
};

export type ServerWelcomeEvent = {
  type: "welcome";
  clientId: string;
  state: ServerSceneState;
};

export type ServerSyncEvent = {
  type: "sync";
  state: ServerSceneState;
};

export type ServerObjCreateEvent = {
  type: "object_created";
  id: string;
  object: SceneObject;
};

export type ServerObjDestroyEvent = {
  type: "object_destroyed";
  id: string;
};

export type ServerObjMoveEvent = {
  type: "object_moved";
  id: string;
  position: SimplePoint;
  movement: MovementKind;
};

export type ServerObjPossessionChangeEvent = {
  type: "object_possession_changed";
  id: string;
  possession: Possession;
};

export type ServerGridConfigChangeEvent = {
  type: "grid_config_changed";
  gridConfig: GridConfig;
};

export type ClientObjCreateEvent = {
  type: "create";
  id: string;
  object: SceneObject;
};

export type ClientObjDestroyEvent = {
  type: "destroy";
  id: string;
};

export type ClientObjClaimEvent = {
  type: "claim";
  objectId: string;
};

export type ClientObjRelinquishEvent = {
  type: "relinquish";
  objectId: string;
};

export type ClientObjDestinationChangeEvent = {
  type: "destination_change";
  objectId: string;
  newDestination: SimplePoint;
  movement: MovementKind;
};

export type ClientChatEvent = {
  type: "chat";
  content: string;
};

export type ServerChatEvent = {
  type: "chat";
  id: string;
  content: string;
  senderId: string;
};

export type ClientGridConfigChangeEvent = {
  type: "grid_config_change";
  gridConfig: GridConfig;
};

/** Multiplayer scene events sent by a client. */
export type ClientSceneEvent =
  | ClientObjCreateEvent
  | ClientObjDestroyEvent
  | ClientObjClaimEvent
  | ClientObjRelinquishEvent
  | ClientObjDestinationChangeEvent
  | ClientGridConfigChangeEvent
  | ClientChatEvent;

/** Multiplayer scene events sent by the server. */
export type ServerSceneEvent =
  | ServerWelcomeEvent
  | ServerSyncEvent
  | ServerObjCreateEvent
  | ServerObjDestroyEvent
  | ServerObjMoveEvent
  | ServerObjPossessionChangeEvent
  | ServerGridConfigChangeEvent
  | ServerChatEvent;

/** Object state update from the server. */
export type ServerObjectUpdate = {
  position?: SimplePoint;
  movement?: MovementKind;
  possession?: Possession;
};

import type {
  ClientSceneEvent,
  MovementKind,
  SceneObject,
  ServerSceneEvent,
  ServerSceneState,
  SessionUser,
} from "@repo/sharedTypes";
import { sanitizeGridConfig } from "./grid.js";
import { asNonEmptyString, sanitizeEnum } from "./primitives.js";
import {
  sanitizePossession,
  sanitizeSceneObject,
  sanitizeServerSceneObject,
  sanitizeSimplePoint,
} from "./scene.js";

const MOVEMENT_KINDS: readonly MovementKind[] = ["keyboard", "drag"];

const parseMessage = (raw: string): Record<string, unknown> | null => {
  let message: unknown;
  try {
    message = JSON.parse(raw);
  } catch {
    return null;
  }
  return typeof message === "object" && message !== null
    ? (message as Record<string, unknown>)
    : null;
};

/**
 * Parse a raw client message into a ClientSceneEvent, sanitizing every field.
 * Returns null for anything that can't be resolved to a valid event.
 */
export const sanitizeClientSceneEvent = (
  raw: string,
): ClientSceneEvent | null => {
  const message = parseMessage(raw);
  if (!message) return null;

  const type = message.type;
  if (typeof type !== "string") return null;

  switch (type) {
    case "create": {
      const id = asNonEmptyString(message.id);
      if (!id) return null;
      return {
        type: "create",
        id,
        object: sanitizeSceneObject(message.object),
      };
    }
    case "destroy": {
      const id = asNonEmptyString(message.id);
      if (!id) return null;
      return { type: "destroy", id };
    }
    case "claim":
    case "relinquish": {
      const objectId = asNonEmptyString(message.objectId);
      if (!objectId) return null;
      return { type, objectId };
    }
    case "destination_change": {
      const objectId = asNonEmptyString(message.objectId);
      if (!objectId) return null;
      return {
        type: "destination_change",
        objectId,
        newDestination: sanitizeSimplePoint(message.newDestination),
        movement: sanitizeEnum(message.movement, MOVEMENT_KINDS, "keyboard"),
      };
    }
    case "grid_config_change": {
      return {
        type: "grid_config_change",
        gridConfig: sanitizeGridConfig(message.gridConfig),
      };
    }
    case "chat": {
      const content = asNonEmptyString(message.content);
      if (!content) return null;
      return { type: "chat", content };
    }
    default:
      return null;
  }
};

const sanitizeUser = (value: unknown): SessionUser => {
  const raw = (value ?? {}) as Partial<SessionUser>;
  return {
    id: asNonEmptyString(raw.id) ?? "",
    username: asNonEmptyString(raw.username) ?? undefined,
  };
};

/** Sanitize a server scene state, including its server-owned objects. */
const sanitizeServerSceneState = (value: unknown): ServerSceneState => {
  const raw = (value ?? {}) as Partial<ServerSceneState>;

  const objects: Record<string, SceneObject> = {};
  if (typeof raw.objects === "object" && raw.objects !== null) {
    for (const [id, object] of Object.entries(raw.objects)) {
      const objectId = asNonEmptyString(id);
      if (!objectId) continue;
      objects[objectId] = sanitizeServerSceneObject(object);
    }
  }

  const users: Record<string, SessionUser> = {};
  if (typeof raw.users === "object" && raw.users !== null) {
    for (const [id, user] of Object.entries(raw.users)) {
      const userId = asNonEmptyString(id);
      if (!userId) continue;
      users[userId] = sanitizeUser(user);
    }
  }

  return { objects, users, gridConfig: sanitizeGridConfig(raw.gridConfig) };
};

/**
 * Parse a raw server message into a ServerSceneEvent, sanitizing every field.
 * Returns null for anything that can't be resolved to a valid event.
 */
export const sanitizeServerSceneEvent = (
  raw: string,
): ServerSceneEvent | null => {
  const message = parseMessage(raw);
  if (!message) return null;

  switch (message.type) {
    case "welcome": {
      const clientId = asNonEmptyString(message.clientId);
      if (!clientId) return null;
      return {
        type: "welcome",
        clientId,
        state: sanitizeServerSceneState(message.state),
      };
    }
    case "sync": {
      return { type: "sync", state: sanitizeServerSceneState(message.state) };
    }
    case "object_created": {
      const id = asNonEmptyString(message.id);
      if (!id) return null;
      return {
        type: "object_created",
        id,
        object: sanitizeServerSceneObject(message.object),
      };
    }
    case "object_destroyed": {
      const id = asNonEmptyString(message.id);
      if (!id) return null;
      return { type: "object_destroyed", id };
    }
    case "object_moved": {
      const id = asNonEmptyString(message.id);
      if (!id) return null;
      return {
        type: "object_moved",
        id,
        position: sanitizeSimplePoint(message.position),
        movement: sanitizeEnum(message.movement, MOVEMENT_KINDS, "keyboard"),
      };
    }
    case "object_possession_changed": {
      const id = asNonEmptyString(message.id);
      if (!id) return null;
      return {
        type: "object_possession_changed",
        id,
        possession: sanitizePossession(message.possession),
      };
    }
    case "grid_config_changed": {
      return {
        type: "grid_config_changed",
        gridConfig: sanitizeGridConfig(message.gridConfig),
      };
    }
    case "chat": {
      const id = asNonEmptyString(message.id);
      const senderId = asNonEmptyString(message.senderId);
      const content = asNonEmptyString(message.content);
      if (!id || !senderId || !content) return null;
      return { type: "chat", id, senderId, content };
    }
    default:
      return null;
  }
};

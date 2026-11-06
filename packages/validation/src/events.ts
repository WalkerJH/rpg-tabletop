import type { ClientSceneEvent, MovementKind } from "@repo/sharedTypes";
import { sanitizeGridConfig } from "./grid.js";
import { asNonEmptyString, sanitizeEnum } from "./primitives.js";
import { sanitizeSceneObject, sanitizeSimplePoint } from "./scene.js";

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
 * Returns null for anything that is not a fully valid event: malformed JSON,
 * unknown event types, or events with missing or invalid required fields.
 * Coercible fields (grid configs, points, movement kinds) are sanitized in
 * place rather than rejected.
 */
export const parseClientSceneEvent = (raw: string): ClientSceneEvent | null => {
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
    default:
      return null;
  }
};

import type { Possession, SceneObject, SimplePoint } from "@repo/sharedTypes";
import { asNonEmptyString, sanitizeFiniteNumber } from "./primitives.js";

/**
 * Coerce an object containing x and y numbers (e.g. a Pixi Point) into
 * a simple point object containing only the cartesian x and y.
 */
export const toSimplePoint = (point: {
  x: number;
  y: number;
}): SimplePoint => ({ x: point.x, y: point.y });

/**
 * Coerce untrusted point data (e.g. received over the network) into a valid
 * SimplePoint. Coordinates must be finite; anything else falls back to the
 * origin.
 */
export const sanitizeSimplePoint = (value: unknown): SimplePoint => {
  const raw = (value ?? {}) as Partial<SimplePoint>;
  return {
    x: sanitizeFiniteNumber(raw.x, 0),
    y: sanitizeFiniteNumber(raw.y, 0),
  };
};

/**
 * Sanitize the object payload of a client `create` event into a valid
 * SceneObject. Fields the client may choose (position, imagePath) are coerced
 * into a valid shape. Possession is server-managed state, so it is forced to
 * idle regardless of the payload; claiming happens only through dedicated
 * claim/relinquish events. This function is specific to that boundary — do not
 * reuse it for data the server owns, or possession would be wiped.
 */
export const sanitizeSceneObject = (value: unknown): SceneObject => {
  const raw = (value ?? {}) as Partial<SceneObject>;
  return {
    position: sanitizeSimplePoint(raw.position),
    imagePath: asNonEmptyString(raw.imagePath) ?? "",
    possession: "idle",
  };
};

/**
 * Coerce untrusted possession data (e.g. received over the network) into a
 * valid Possession. Anything that isn't idle or a possession carrying a
 * non-empty client id falls back to idle.
 */
export const sanitizePossession = (value: unknown): Possession => {
  if (value === "idle") return "idle";
  const clientId = asNonEmptyString(
    (value as { clientId?: unknown } | null | undefined)?.clientId,
  );
  return clientId ? { clientId } : "idle";
};

/**
 * Sanitize a server-owned scene object. Unlike sanitizeSceneObject, the
 * server's possession value is preserved rather than forced to idle.
 */
export const sanitizeServerSceneObject = (value: unknown): SceneObject => {
  const raw = (value ?? {}) as Partial<SceneObject>;
  return {
    position: sanitizeSimplePoint(raw.position),
    imagePath: asNonEmptyString(raw.imagePath) ?? "",
    possession: sanitizePossession(raw.possession),
  };
};

/** Server-side an object is either idle or owned by a specific client. */
export const isIdlePossession = (
  possession: Possession,
): possession is "idle" => possession === "idle";

export const getPossessionClientId = (
  possession: Possession,
): string | undefined =>
  typeof possession === "object" ? possession.clientId : undefined;

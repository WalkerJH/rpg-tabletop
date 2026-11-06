import type { Posession, SceneObject, SimplePoint } from "@repo/sharedTypes";
import { asNonEmptyString, sanitizeFiniteNumber } from "./primitives.js";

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
 * Coerce untrusted scene object data (e.g. received over the network) into a
 * valid SceneObject. Possession is server-managed state, so it is always
 * reset to idle; objects are claimed through dedicated events afterwards.
 */
export const sanitizeSceneObject = (value: unknown): SceneObject => {
  const raw = (value ?? {}) as Partial<SceneObject>;
  return {
    position: sanitizeSimplePoint(raw.position),
    imagePath: asNonEmptyString(raw.imagePath) ?? "",
    posession: "idle",
  };
};

/** Server-side an object is either idle or owned by a specific client. */
export const isIdlePosession = (posession: Posession): posession is "idle" =>
  posession === "idle";

export const getPosessionClientId = (
  posession: Posession,
): string | undefined =>
  typeof posession === "object" ? posession.clientId : undefined;

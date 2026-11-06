import type { GridConfig, GridType } from "@repo/sharedTypes";
import { sanitizeClampedInteger, sanitizeEnum } from "./primitives.js";

const GRID_TYPES: readonly GridType[] = ["square", "hexFlat", "hexPointy"];

const MIN_GRID_DIMENSION = 1;
const MAX_GRID_DIMENSION = 200;

/**
 * Coerce untrusted grid config data (e.g. received over the network) into a
 * valid GridConfig, falling back to safe defaults for invalid fields.
 */
export const sanitizeGridConfig = (value: unknown): GridConfig => {
  const raw = (value ?? {}) as Partial<GridConfig>;
  return {
    gridType: sanitizeEnum(raw.gridType, GRID_TYPES, "square"),
    numRows: sanitizeClampedInteger(
      raw.numRows,
      MIN_GRID_DIMENSION,
      MAX_GRID_DIMENSION,
    ),
    numCols: sanitizeClampedInteger(
      raw.numCols,
      MIN_GRID_DIMENSION,
      MAX_GRID_DIMENSION,
    ),
  };
};

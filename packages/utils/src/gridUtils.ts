import type { HexGridType } from "@repo/sharedTypes";
import { type Graphics, Point, type StrokeStyle } from "pixi.js";
import { lerp } from "./mathUtils.js";

/**
 * Snaps a point to the center of the nearest square grid cell, given the grid
 * cell size. Returns the aligned coordinates as a new Point.
 */
export const snapToSquareGrid = (position: Point, gridSize: number) => {
  const halfSize = gridSize / 2;
  return new Point(
    Math.round((position.x - halfSize) / gridSize) * gridSize + halfSize,
    Math.round((position.y - halfSize) / gridSize) * gridSize + halfSize,
  );
};

/**
 * Returns the Euclidean distance between two points.
 */
export const getDistance = (a: Point, b: Point) => {
  return Math.hypot(b.x - a.x, b.y - a.y);
};

/**
 * Moves from a start point toward an end point by a fixed step size
 * ("speed"), returning the resulting point. If the step exceeds the
 * remaining distance, the result is the end point.
 */
export const moveTowardsPoint = (start: Point, end: Point, speed: number) => {
  const totalDistance = getDistance(start, end);
  const time = speed / totalDistance;
  return new Point(lerp(start.x, end.x, time), lerp(start.y, end.y, time));
};

/**
 * An axial hex coordinate. We use axial rather than offset coordinates as
 * the canonical storage format, since axial coordinates support cheap
 * arithmetic (neighbors, distances, rounding) that offset coordinates do
 * not. Offset coordinates are derived on demand for rendering and movement.
 */
export type HexPoint = { q: number; r: number };

/**
 * Describes a hex grid: its orientation and the size of its hexes. The size
 * is the hex "radius", i.e. the distance from a hex's center to any of its
 * corners, in pixels.
 */
export type HexLayout = {
  orientation: HexGridType;
  size: number;
};

/** A movement direction in screen space, for keyboard-driven hex movement. */
export type HexMoveDirection = "up" | "down" | "left" | "right";

const SQRT3 = Math.sqrt(3);

/**
 * Rounds fractional axial coordinates to the nearest integer hex, by
 * rounding the equivalent cube coordinates and repairing whichever axis has
 * the largest rounding error, so that the cube constraint q + r + s = 0
 * always holds. This is the core of pixel-to-hex snapping.
 */
const roundAxial = (q: number, r: number): HexPoint => {
  const s = -q - r;
  let rq = Math.round(q);
  let rr = Math.round(r);
  let rs = Math.round(s);

  const dq = Math.abs(rq - q);
  const dr = Math.abs(rr - r);
  const ds = Math.abs(rs - s);

  if (dq > dr && dq > ds) {
    rq = -rr - rs;
  } else if (dr > ds) {
    rr = -rq - rs;
  } else {
    rs = -rq - rr;
  }
  return { q: rq, r: rr };
};

/**
 * Returns the pixel centerpoint of the hex at the given axial coordinate,
 * based on the grid layout.
 */
export const getHexCenter = (hex: HexPoint, layout: HexLayout): Point => {
  const { size } = layout;

  if (layout.orientation === "hexPointy") {
    return new Point(size * SQRT3 * (hex.q + hex.r / 2), size * 1.5 * hex.r);
  }
  return new Point(size * 1.5 * hex.q, size * SQRT3 * (hex.r + hex.q / 2));
};

/**
 * Finds the hex nearest to the given pixel position and returns its axial
 * coordinates, based on the grid layout. Works for both orientations. Use
 * snapToHexGrid to get the hex's pixel centerpoint directly.
 */
export const pixelToHex = (pixel: Point, layout: HexLayout): HexPoint => {
  const { size } = layout;

  const q =
    layout.orientation === "hexPointy"
      ? ((SQRT3 / 3) * pixel.x - pixel.y / 3) / size
      : ((2 / 3) * pixel.x) / size;
  const r =
    layout.orientation === "hexPointy"
      ? ((2 / 3) * pixel.y) / size
      : (-pixel.x / 3 + (SQRT3 / 3) * pixel.y) / size;

  return roundAxial(q, r);
};

/**
 * Snaps a pixel position to the centerpoint of the nearest hex, based on
 * the grid layout.
 */
export const snapToHexGrid = (pixel: Point, layout: HexLayout): Point => {
  return getHexCenter(pixelToHex(pixel, layout), layout);
};

/**
 * Converts an axial hex coordinate to "offset" coordinates (column and row),
 * which map directly onto a pseudo-rectangular grid of numCols x numRows
 * hexes. Rows (pointy-top) or columns (flat-top) are odd-shifted, the
 * standard convention for rectangular hex maps. The bitwise parity check
 * also works for negative coordinates, so the conversion is invertible
 * everywhere.
 */
export const getHexOffset = (hex: HexPoint, layout: HexLayout) => {
  if (layout.orientation === "hexPointy") {
    return { col: hex.q + (hex.r - (hex.r & 1)) / 2, row: hex.r };
  }
  return { col: hex.q, row: hex.r + (hex.q - (hex.q & 1)) / 2 };
};

/**
 * Converts offset (column, row) coordinates back to an axial hex
 * coordinate. See getHexOffset.
 */
export const offsetToHex = (
  col: number,
  row: number,
  layout: HexLayout,
): HexPoint => {
  if (layout.orientation === "hexPointy") {
    return { q: col - (row - (row & 1)) / 2, r: row };
  }
  return { q: col, r: row - (col - (col & 1)) / 2 };
};

/**
 * Returns the hex adjacent to the given hex in a screen-space direction
 * ("up", "down", "left" or "right"), for keyboard-driven movement.
 *
 * For pointy-top layouts, horizontal neighbors are direct axial neighbors,
 * while vertical movement "waltzes" between the two diagonal axial
 * neighbors, so each step visually swings sideways by sqrt(3)/2 * size while
 * descending a row. For flat-top layouts this is mirrored: vertical
 * neighbors are direct and horizontal movement waltzes.
 *
 * The waltz is implemented implicitly: a screen-space step always advances
 * the column or row by one in offset space, and converting back to axial
 * coordinates yields the correct diagonal neighbor. This also means
 * rectangular bounds (numCols x numRows) can be enforced by clamping the
 * offset coordinates before converting back.
 */
export const moveHexInDirection = (
  hex: HexPoint,
  layout: HexLayout,
  direction: HexMoveDirection,
): HexPoint => {
  const { col, row } = getHexOffset(hex, layout);

  const dRow = direction === "up" ? -1 : direction === "down" ? 1 : 0;
  const dCol = direction === "left" ? -1 : direction === "right" ? 1 : 0;

  return offsetToHex(col + dCol, row + dRow, layout);
};

/**
 * Draws a hexagon outline on a Pixi Graphics object, centered at the given
 * point with the given radius. Orientation is either flat-top or
 * pointy-top, and the outline is stroked with the given style.
 */
export const drawHex = (
  graphics: Graphics,
  center: Point,
  radius: number,
  orientation: HexGridType,
  stroke: StrokeStyle,
) => {
  const startAngle = orientation === "hexFlat" ? 0 : Math.PI / 6;

  for (let i = 0; i < 6; i++) {
    const angle = startAngle + (i * Math.PI) / 3;
    const x = center.x + radius * Math.cos(angle);
    const y = center.y + radius * Math.sin(angle);

    if (i === 0) {
      graphics.moveTo(x, y);
    } else {
      graphics.lineTo(x, y);
    }
  }
  graphics.closePath();
  graphics.stroke(stroke);
};

import type { GridConfig, HexGridType } from "@repo/sharedTypes";
import { drawHex, getHexLayout } from "@repo/utils";
import { type Container, type Graphics, Point } from "pixi.js";
import { sceneRendering } from "./constants.js";

/** Draws a grid of the given configuration into the graphics. */
export type GridRenderer = (
  grid: Container,
  graphics: Graphics,
  gridConfig: GridConfig,
) => void;

export const renderSquare: GridRenderer = (
  grid,
  graphics,
  { numCols, numRows },
) => {
  // Reset any offset left behind by a previously rendered grid type (e.g. hex).
  grid.position.set(0, 0);

  const gridSpaceSize = sceneRendering.gridSpaceSize;
  const gridWidth = gridSpaceSize * numCols;
  const gridHeight = gridSpaceSize * numRows;

  for (let x = 0; x <= gridWidth; x += gridSpaceSize) {
    graphics.moveTo(x, 0).lineTo(x, gridHeight);
  }

  for (let y = 0; y <= gridHeight; y += gridSpaceSize) {
    graphics.moveTo(0, y).lineTo(gridWidth, y);
  }

  graphics.stroke({ color: "#979797", pixelLine: true });
};

export const renderHex: GridRenderer = (grid, graphics, gridConfig) => {
  const hexType = gridConfig.gridType as HexGridType;
  // Hexes are sized by their inner (flat-to-flat) diameter, not their outer one.
  const radius = getHexLayout(hexType, sceneRendering.gridSpaceSize).size;
  const isPointy = hexType === "hexPointy";
  const sqrt3 = Math.sqrt(3);

  // Center-to-center spacing between adjacent columns and rows.
  const spacingX = isPointy ? sqrt3 * radius : 1.5 * radius;
  const spacingY = isPointy ? 1.5 * radius : sqrt3 * radius;

  // Draw a pseudo-rectangular grid, centered at the origin so that the
  // center of the first hex (0, 0) sits at (0, 0) in local space.
  // Pointy-top grids stagger odd rows to the right by half
  // the column spacing, while flat-top grids stagger odd columns down by
  // half the row spacing.
  for (let row = 0; row < gridConfig.numRows; row++) {
    for (let col = 0; col < gridConfig.numCols; col++) {
      const staggerX = isPointy ? row % 2 : 0;
      const staggerY = isPointy ? 0 : col % 2;

      const center = new Point(
        spacingX * col + staggerX * spacingX * 0.5,
        spacingY * row + staggerY * spacingY * 0.5,
      );

      drawHex(graphics, center, radius, hexType, {
        color: "#979797",
        pixelLine: true,
      });
    }
  }

  // Offset the container so that the grid's bounding box starts at (0, 0)
  // in the parent's coordinate system.
  const offsetX = isPointy ? (sqrt3 * radius) / 2 : radius;
  const offsetY = isPointy ? radius : (sqrt3 * radius) / 2;
  grid.position.set(offsetX, offsetY);
};

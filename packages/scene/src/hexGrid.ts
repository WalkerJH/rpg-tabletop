import type { HexGridType } from "@repo/sharedTypes";
import { drawHex } from "@repo/utils";
import { Container, Graphics, Point } from "pixi.js";
import { sceneRendering } from "./constants.js";
import type { ClientScene } from "./index.js";

export class HexGrid extends Container {
  private graphics = new Graphics();

  public constructor(private scene: ClientScene) {
    super();

    this.addChild(this.graphics);
    this.render();
  }

  private render() {
    const { gridType, numCols, numRows } = this.scene.gridConfig;
    const hexType: HexGridType = gridType === "square" ? "hexFlat" : gridType;
    const radius = sceneRendering.gridSpaceSize / 2;
    const isPointy = hexType === "hexPointy";
    const sqrt3 = Math.sqrt(3);

    // Center-to-center spacing between adjacent columns and rows.
    const spacingX = isPointy ? sqrt3 * radius : 1.5 * radius;
    const spacingY = isPointy ? 1.5 * radius : sqrt3 * radius;

    this.graphics.clear();

    // Draw a pseudo-rectangular grid, centered at the origin so that the
    // center of the first hex (0, 0) sits at (0, 0) in local space. This
    // matches the coordinate system of the hex utils in @repo/utils, so
    // local positions can be snapped directly with pixelToHex and
    // snapToHexGrid. Pointy-top grids stagger odd rows to the right by half
    // the column spacing, while flat-top grids stagger odd columns down by
    // half the row spacing.
    for (let row = 0; row < numRows; row++) {
      for (let col = 0; col < numCols; col++) {
        const staggerX = isPointy ? row % 2 : 0;
        const staggerY = isPointy ? 0 : col % 2;

        const center = new Point(
          spacingX * col + staggerX * spacingX * 0.5,
          spacingY * row + staggerY * spacingY * 0.5,
        );

        drawHex(this.graphics, center, radius, hexType, {
          color: "#979797",
          pixelLine: true,
        });
      }
    }

    // Offset the container so that the grid's bounding box starts at (0, 0)
    // in the parent's coordinate system.
    const offsetX = isPointy ? (sqrt3 * radius) / 2 : radius;
    const offsetY = isPointy ? radius : (sqrt3 * radius) / 2;
    this.position.set(offsetX, offsetY);
  }
}

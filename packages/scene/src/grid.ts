import type { GridConfig, GridType } from "@repo/sharedTypes";
import { sanitizeGridConfig } from "@repo/validation";
import { Container, Graphics, Point } from "pixi.js";
import { type GridRenderer, renderHex, renderSquare } from "./gridRenderers.js";

const renderers: Record<GridType, GridRenderer> = {
  square: renderSquare,
  hexFlat: renderHex,
  hexPointy: renderHex,
};

/**
 * The container rendering the scene grid. Owns the active grid config and
 * re-renders in place when it changes; since rendering is a pure function of
 * the config, the container never needs to be recreated.
 */
export class Grid extends Container {
  private readonly graphics = new Graphics();
  private gridConfig: GridConfig;

  public constructor(gridConfig: GridConfig) {
    super();

    this.gridConfig = gridConfig;
    this.addChild(this.graphics);
    this.render();
  }

  /** The active (sanitized) grid configuration. */
  public get config(): GridConfig {
    return this.gridConfig;
  }

  /**
   * Apply a new grid configuration and re-render. Returns true when the scene
   * state changed.
   */
  public applyConfig(gridConfig: GridConfig): boolean {
    const nextConfig = sanitizeGridConfig(gridConfig);
    const current = this.gridConfig;
    if (
      current.gridType === nextConfig.gridType &&
      current.numRows === nextConfig.numRows &&
      current.numCols === nextConfig.numCols
    ) {
      return false;
    }

    this.gridConfig = nextConfig;
    this.render();
    return true;
  }

  /** Convert a stage-space point into grid-space. */
  public toGridSpace(point: Point): Point {
    return new Point(point.x - this.position.x, point.y - this.position.y);
  }

  /** Convert a grid-space point back into stage-space. */
  public toStageSpace(point: Point): Point {
    return new Point(point.x + this.position.x, point.y + this.position.y);
  }

  private render() {
    this.graphics.clear();
    renderers[this.gridConfig.gridType](this, this.graphics, this.gridConfig);
  }
}

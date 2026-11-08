import type { GridConfig, GridType } from "@repo/sharedTypes";
import { deepEqual } from "@repo/utils";
import { sanitizeGridConfig } from "@repo/validation";
import { Container, Graphics, Point } from "pixi.js";
import { sceneEvents } from "../events.js";
import { type GridRenderer, renderHex, renderSquare } from "./gridRenderers.js";

const renderers: Record<GridType, GridRenderer> = {
  square: renderSquare,
  hexFlat: renderHex,
  hexPointy: renderHex,
};

/** Scene grid renderer. Owns the grid configuration and its single mutation path. */
export class Grid extends Container {
  private readonly graphics = new Graphics();
  private _config: GridConfig;

  public constructor(gridConfig: GridConfig) {
    super();

    this._config = sanitizeGridConfig(gridConfig);
    this.addChild(this.graphics);
    this.render(this._config);
  }

  /** Current grid configuration. */
  public get config(): GridConfig {
    return this._config;
  }

  /**
   * Apply a grid configuration update: sanitize, dedupe against the current
   * config, re-render, and notify. Returns false when nothing changed.
   */
  public apply(gridConfig: GridConfig): boolean {
    const sanitizedConfig = sanitizeGridConfig(gridConfig);
    if (deepEqual(sanitizedConfig, this.config)) {
      return false;
    }

    this._config = sanitizedConfig;
    this.render(sanitizedConfig);
    sceneEvents.emit("gridConfigChanged", sanitizedConfig);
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

  public render(gridConfig: GridConfig) {
    this.graphics.clear();
    renderers[gridConfig.gridType](this, this.graphics, gridConfig);
  }
}

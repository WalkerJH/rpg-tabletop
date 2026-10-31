import { clamp, lerp } from "@repo/utils";
import {
  type Application,
  type FederatedPointerEvent,
  type FederatedWheelEvent,
  Point,
  Rectangle,
  type Ticker,
} from "pixi.js";
import { sceneRendering } from "./constants.js";

/**
 * Client-side pan and zoom. Works by transforming the stage, so the grid and
 * all scene objects stay in world coordinates without any per-object changes
 * (federated events like `getLocalPosition(stage)` already account for the
 * stage transform).
 */
export class Camera {
  private readonly app: Application;
  private readonly gridWidth: number;
  private readonly gridHeight: number;

  /**
   * Stage hit area in stage-local coordinates. Unlike `app.screen`, this is
   * kept in sync with the camera transform so the whole visible area stays
   * interactive when zoomed out and panned.
   */
  private readonly hitArea = new Rectangle();

  private targetScale = 1;
  private readonly targetPosition = new Point();
  /**
   * Screen point and the world point under it at the time of the last wheel
   * event. While set (and not panning), the position is derived from these so
   * the world point stays under the cursor while the scale eases to its target.
   */
  private zoomAnchor: { screen: Point; world: Point } | null = null;
  private isPanning = false;
  private panCapture: { stagePosition: Point; global: Point } | null = null;

  private readonly boundPointerDown = this.handlePointerDown.bind(this);
  private readonly boundPointerMove = this.handlePointerMove.bind(this);
  private readonly boundPointerUp = this.handlePointerUp.bind(this);
  private readonly boundWheel = this.handleWheel.bind(this);
  private readonly boundTick = this.onTick.bind(this);

  public constructor(app: Application, gridWidth: number, gridHeight: number) {
    this.app = app;
    this.gridWidth = gridWidth;
    this.gridHeight = gridHeight;

    this.app.stage.on("pointerdown", this.boundPointerDown);
    this.app.stage.on("pointermove", this.boundPointerMove);
    this.app.stage.on("pointerup", this.boundPointerUp);
    this.app.stage.on("pointerupoutside", this.boundPointerUp);
    this.app.stage.on("wheel", this.boundWheel);
    this.app.ticker.add(this.boundTick);
    this.app.stage.hitArea = this.hitArea;

    this.updateHitArea();
  }

  /** Smoothly center the grid at scale 1. */
  public resetView() {
    this.targetScale = 1;
    this.zoomAnchor = null;
    this.targetPosition.set(
      (this.app.screen.width - this.gridWidth) / 2,
      (this.app.screen.height - this.gridHeight) / 2,
    );
  }

  private get stage() {
    return this.app.stage;
  }

  private handleWheel(event: FederatedWheelEvent) {
    event.preventDefault();

    // Exponential factor keeps wheel and trackpad deltas consistent.
    const factor = Math.exp(-event.deltaY * sceneRendering.wheelZoomSpeed);
    this.targetScale = clamp(
      this.targetScale * factor,
      sceneRendering.minZoom,
      sceneRendering.maxZoom,
    );

    this.zoomAnchor = {
      screen: new Point(event.global.x, event.global.y),
      world: new Point(
        (event.global.x - this.stage.position.x) / this.stage.scale.x,
        (event.global.y - this.stage.position.y) / this.stage.scale.y,
      ),
    };
  }

  private handlePointerDown(event: FederatedPointerEvent) {
    if (event.button !== 1) return;

    // Prevent the browser's middle-click autoscroll.
    event.preventDefault();
    this.isPanning = true;
    this.zoomAnchor = null;
    this.targetPosition.set(this.stage.position.x, this.stage.position.y);
    this.panCapture = {
      stagePosition: new Point(this.stage.position.x, this.stage.position.y),
      global: new Point(event.global.x, event.global.y),
    };
  }

  private handlePointerMove(event: FederatedPointerEvent) {
    if (!this.isPanning || !this.panCapture) return;

    this.targetPosition.set(
      this.panCapture.stagePosition.x +
        (event.global.x - this.panCapture.global.x),
      this.panCapture.stagePosition.y +
        (event.global.y - this.panCapture.global.y),
    );
  }

  private handlePointerUp(event: FederatedPointerEvent) {
    if (event.button !== 1 || !this.isPanning) return;

    this.isPanning = false;
    this.panCapture = null;
  }

  private onTick(ticker: Ticker) {
    // Frame-rate independent easing factors.
    const zoomT =
      1 - Math.exp((-ticker.deltaMS / 1000) * sceneRendering.zoomSmoothness);
    const panT =
      1 - Math.exp((-ticker.deltaMS / 1000) * sceneRendering.panSmoothness);

    const scale = lerp(this.stage.scale.x, this.targetScale, zoomT);
    this.stage.scale.set(scale, scale);

    if (this.zoomAnchor && !this.isPanning) {
      this.stage.position.set(
        this.zoomAnchor.screen.x - this.zoomAnchor.world.x * scale,
        this.zoomAnchor.screen.y - this.zoomAnchor.world.y * scale,
      );
    } else {
      this.stage.position.set(
        lerp(this.stage.position.x, this.targetPosition.x, panT),
        lerp(this.stage.position.y, this.targetPosition.y, panT),
      );
    }

    this.updateHitArea();
  }

  private updateHitArea() {
    // The visible area in stage-local space is the screen rectangle
    // inverse-transformed by the camera.
    this.hitArea.x = -this.stage.position.x / this.stage.scale.x;
    this.hitArea.y = -this.stage.position.y / this.stage.scale.y;
    this.hitArea.width = this.app.screen.width / this.stage.scale.x;
    this.hitArea.height = this.app.screen.height / this.stage.scale.y;
  }

  public cleanUp() {
    this.app.stage.off("pointerdown", this.boundPointerDown);
    this.app.stage.off("pointermove", this.boundPointerMove);
    this.app.stage.off("pointerup", this.boundPointerUp);
    this.app.stage.off("pointerupoutside", this.boundPointerUp);
    this.app.stage.off("wheel", this.boundWheel);
    this.app.ticker.remove(this.boundTick);
  }
}

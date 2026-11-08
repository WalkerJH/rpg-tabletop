import {
  type Application,
  type Container,
  type FederatedPointerEvent,
  Graphics,
  Point,
  Rectangle,
} from "pixi.js";
import { ClientSceneObject } from "../clientSceneObject.js";
import { sceneRendering } from "../constants.js";
import type { Mouse } from "../input/mouse.js";

/** Collaborators SelectionManager needs, instead of the full scene. */
export interface SelectionDependencies {
  /** Pixi application, used for stage events, the ticker, and coordinate transforms. */
  app: Application;
  /** Scene objects to hit-test and move in group drags. */
  objects: Map<string, ClientSceneObject>;
  /** Mouse input, used to track the marquee cursor position. */
  mouse: Mouse;
}

/**
 * Rectangular drag-to-select. A left press on empty scene space (the grid and
 * the bare stage both count as empty) starts a marquee rectangle from that
 * point to the cursor. While the press is held, every idle scene object
 * intersecting the rectangle is selected; objects possessed by another client
 * are never selected. Also coordinates group drags so that dragging one
 * object moves its whole selection with it.
 */
export class SelectionManager {
  /** True while an object is dragging its whole selection along. */
  public isGroupDragActive = false;

  /** Stage-space start corner of the active marquee, or null when idle. */
  private dragStart: Point | null = null;
  private readonly rect = new Graphics();

  private readonly boundPointerDown = this.handlePointerDown.bind(this);
  private readonly boundPointerUp = this.handlePointerUp.bind(this);
  private readonly boundTick = this.onTick.bind(this);

  public constructor(private deps: SelectionDependencies) {
    this.rect.eventMode = "none";
    this.rect.visible = false;

    this.deps.app.stage.on("pointerdown", this.boundPointerDown);
    this.deps.app.stage.on("pointerup", this.boundPointerUp);
    this.deps.app.stage.on("pointerupoutside", this.boundPointerUp);
    this.deps.app.ticker.add(this.boundTick);
  }

  /**
   * Start a drag on every selected object except the initiator. Each object
   * receives the same cursor position, so the selection keeps its formation.
   */
  public startGroupDrag(
    initiator: ClientSceneObject,
    cursorLocal: Point,
  ): void {
    this.isGroupDragActive = true;
    for (const object of this.deps.objects.values()) {
      if (object === initiator || !object.isSelected) continue;
      object.startDrag(cursorLocal);
    }
  }

  /** Mark the end of a group drag, re-enabling deselect-on-click-elsewhere. */
  public endGroupDrag(): void {
    this.isGroupDragActive = false;
  }

  public cleanUp(): void {
    this.deps.app.stage.off("pointerdown", this.boundPointerDown);
    this.deps.app.stage.off("pointerup", this.boundPointerUp);
    this.deps.app.stage.off("pointerupoutside", this.boundPointerUp);
    this.deps.app.ticker.remove(this.boundTick);
    this.rect.destroy();
  }

  private handlePointerDown(event: FederatedPointerEvent): void {
    if (event.button !== 0 || this.dragStart) return;
    if (this.isTargetSceneObject(event)) return;

    this.dragStart = event.getLocalPosition(this.deps.app.stage);
    // Objects created since the last drag render above the marquee; re-add it
    // to keep it the topmost child of the stage.
    this.deps.app.stage.addChild(this.rect);
  }

  private handlePointerUp(event: FederatedPointerEvent): void {
    if (event.button !== 0 || !this.dragStart) return;

    this.dragStart = null;
    this.rect.visible = false;
  }

  private onTick(): void {
    if (!this.dragStart) return;

    const mousePosition = this.deps.mouse.position;
    if (!mousePosition) return;

    const rectangle = new Rectangle(
      Math.min(this.dragStart.x, mousePosition.x),
      Math.min(this.dragStart.y, mousePosition.y),
      Math.abs(mousePosition.x - this.dragStart.x),
      Math.abs(mousePosition.y - this.dragStart.y),
    );

    this.redraw(rectangle);
    this.applyRectSelection(rectangle);
  }

  private redraw(rectangle: Rectangle): void {
    this.rect.clear();
    this.rect.rect(rectangle.x, rectangle.y, rectangle.width, rectangle.height);
    this.rect.fill({
      color: sceneRendering.selectionRectColor,
      alpha: sceneRendering.selectionRectFillAlpha,
    });
    this.rect.stroke({
      // Divide by the stage scale so the outline stays constant on screen.
      width:
        sceneRendering.selectionRectStrokeWidth / this.deps.app.stage.scale.x,
      color: sceneRendering.selectionRectColor,
    });
    this.rect.visible = true;
  }

  /**
   * Select every idle object whose bounds intersect the marquee. Bounds are
   * compared in screen space: the camera transform is translate and scale
   * only, so the stage-space rectangle maps to an axis-aligned screen one.
   */
  private applyRectSelection(rectangle: Rectangle): void {
    const stage = this.deps.app.stage;
    const topLeft = stage.toGlobal(new Point(rectangle.x, rectangle.y));
    const bottomRight = stage.toGlobal(
      new Point(rectangle.x + rectangle.width, rectangle.y + rectangle.height),
    );
    const screenRect = new Rectangle(
      Math.min(topLeft.x, bottomRight.x),
      Math.min(topLeft.y, bottomRight.y),
      Math.abs(bottomRight.x - topLeft.x),
      Math.abs(bottomRight.y - topLeft.y),
    );

    for (const object of this.deps.objects.values()) {
      if (!object.isIdle() || object.isSelected) continue;

      const bounds = object.getBounds();
      const intersects =
        bounds.x < screenRect.x + screenRect.width &&
        bounds.x + bounds.width > screenRect.x &&
        bounds.y < screenRect.y + screenRect.height &&
        bounds.y + bounds.height > screenRect.y;

      if (intersects) {
        object.select();
      }
    }
  }

  /** Whether the press target is (inside) a scene object rather than empty space. */
  private isTargetSceneObject(event: FederatedPointerEvent): boolean {
    let target: Container | null = event.target;
    while (target) {
      if (target instanceof ClientSceneObject) return true;
      target = target.parent;
    }
    return false;
  }
}

import type { MovementKind, Possession } from "@repo/sharedTypes";
import {
  getDistance,
  getHexCenter,
  getHexLayout,
  type HexMoveDirection,
  lerp,
  moveHexInDirection,
  moveTowardsPoint,
  pixelToHex,
  snapToGrid,
} from "@repo/utils";
import {
  getPossessionClientId,
  isIdlePossession,
  toSimplePoint,
} from "@repo/validation";
import {
  Container,
  type DestroyOptions,
  type FederatedPointerEvent,
  Graphics,
  Point,
  Sprite,
  type Ticker,
} from "pixi.js";
import { networking, sceneRendering } from "./constants.js";
import type { ClientScene, ObjectServerTarget } from "./types.js";

export class ClientSceneObject extends Container {
  public possession: Possession = "idle";

  public isSelected = false;
  private selectionIndicator: Graphics | null = null;

  /** Where this client wants the object to go. */
  private localDestination: Point | null = null;
  /** Server-reported position and the speed used to ease toward it. */
  private serverTarget: { position: Point; speed: number } | null = null;

  private isClientDragging = false;
  private dragOffset: Point | null = null;
  private dragSendAccumulator = 0;

  private sizeAnimationProgress = -1;
  private sizeAnimationFrom = 1;
  private sizeAnimationTo = 1;
  private restScale = 1;

  public constructor(
    private scene: ClientScene,
    public id: string,
    position: Point,
    imagePath: string,
  ) {
    super();

    const imageAsset = this.scene.imageAssets[imagePath];
    if (!imageAsset) {
      throw new Error(
        "Scene object creation failed: image asset does not exist.",
      );
    }
    this.addChild(new Sprite(imageAsset));

    const selectionIndicator = new Graphics()
      .rect(0, 0, this.width, this.height)
      .stroke({ width: 3, color: "white" });
    selectionIndicator.visible = false;
    this.addChild(selectionIndicator);
    this.selectionIndicator = selectionIndicator;

    this.setSize(sceneRendering.gridSpaceSize, sceneRendering.gridSpaceSize);
    this.restScale = this.scale.x;
    const bounds = this.getLocalBounds();
    this.pivot.set(bounds.width / 2, bounds.height / 2);
    this.position = position;

    this.eventMode = "dynamic";

    this.scene.app.stage.on("pointerdown", this.handleGlobalPointerDown);
    this.scene.app.stage.on("pointerup", this.handleGlobalPointerUp);
    this.scene.app.stage.on("pointerupoutside", this.handleGlobalPointerUp);
    this.on("pointerdown", this.handlePointerDown);

    this.scene.app.ticker.add(this.onTick);

    this.scene.objects.set(id, this);
  }

  public isIdle(): boolean {
    return isIdlePossession(this.possession);
  }

  public isOwnedByMe(): boolean {
    const myClientId = this.scene.networking.getClientId();
    return getPossessionClientId(this.possession) === myClientId;
  }

  public isOwnedByOther(): boolean {
    return (
      !isIdlePossession(this.possession) &&
      getPossessionClientId(this.possession) !==
        this.scene.networking.getClientId()
    );
  }

  public applyClientMove(newDestination: Point) {
    if (this.isOwnedByOther() || this.localDestination) return;

    // Claim idle objects when movement starts so other clients cannot move
    // them until this movement finishes (relinquished on arrival).
    if (this.isIdle()) {
      const myClientId = this.scene.networking.getClientId();
      if (!myClientId) return;

      this.scene.networking.send({
        type: "claim",
        objectId: this.id,
      });
      this.possession = { clientId: myClientId };
    }

    this.localDestination = newDestination;
    this.serverTarget = null;
    this.scene.networking.send({
      type: "destination_change",
      objectId: this.id,
      newDestination: toSimplePoint(newDestination),
      movement: "keyboard",
    });
  }

  /**
   * Apply the latest authoritative state for this object. The position is
   * treated as a target to interpolate toward, not an instantaneous move,
   * unless the object is owned locally or currently being dragged.
   */
  public applyServerTarget(target: ObjectServerTarget) {
    const isOwnedByOtherNow =
      target.possession !== undefined &&
      !isIdlePossession(target.possession) &&
      getPossessionClientId(target.possession) !==
        this.scene.networking.getClientId();

    if (isOwnedByOtherNow && target.possession !== undefined) {
      this.possession = target.possession;
      this.deselect();
      this.localDestination = null;
      this.serverTarget = null;
    } else if (
      target.possession !== undefined &&
      !this.isOwnedByMe() &&
      !this.isClientDragging
    ) {
      this.possession = target.possession;
    }

    if (target.position === undefined) {
      // Pure possession update: don't disturb any in-flight movement target.
      return;
    }

    if (this.isOwnedByMe() || this.isClientDragging) return;

    if (this.localDestination) return;

    const targetPoint = new Point(target.position.x, target.position.y);
    if (targetPoint.equals(this.position)) {
      this.serverTarget = null;
      return;
    }
    if (this.serverTarget?.position.equals(targetPoint)) return;

    this.serverTarget = {
      position: targetPoint,
      speed: this.getMovementSpeed(targetPoint, target.movement ?? "keyboard"),
    };
  }

  private getMovementSpeed(target: Point, movement: MovementKind) {
    if (movement === "keyboard") return sceneRendering.moveSpeed;

    const catchUpSeconds = networking.objectDragUpdateInterval / 1000;
    return Math.min(
      getDistance(this.position, target) / catchUpSeconds,
      sceneRendering.dragMaxSpeed,
    );
  }

  public deselect() {
    this.isSelected = false;
    if (this.selectionIndicator) {
      this.selectionIndicator.visible = false;
    }
  }

  public select() {
    if (this.isSelected) return;
    this.isSelected = true;
    if (this.selectionIndicator) {
      this.selectionIndicator.visible = true;
    }
  }

  private handlePointerDown = (event: FederatedPointerEvent) => {
    const myClientId = this.scene.networking.getClientId();
    if (!myClientId) return;
    if (event.button !== 0) return;

    if (this.isIdle()) {
      const wasSelected = this.isSelected;
      this.select();

      if (!this.isClientDragging) {
        const localPosition = event.getLocalPosition(this.scene.app.stage);
        this.startDrag(localPosition);

        // An already-selected object drags its whole selection with it; a
        // fresh click selects just this object (others deselect below).
        if (wasSelected) {
          this.scene.selection.startGroupDrag(this, localPosition);
        }
      }
    }
  };

  /**
   * Claim possession locally and begin a client-driven drag toward the given
   * stage-space cursor position.
   */
  public startDrag(cursorLocal: Point) {
    const myClientId = this.scene.networking.getClientId();
    if (!myClientId || !this.isIdle() || this.isClientDragging) return;

    this.scene.networking.send({
      type: "claim",
      objectId: this.id,
    });
    this.possession = { clientId: myClientId };
    this.localDestination = null;
    this.serverTarget = null;
    this.isClientDragging = true;
    this.dragOffset = new Point(cursorLocal.x - this.x, cursorLocal.y - this.y);
    this.sizeAnimationFrom = this.scale.x;
    this.sizeAnimationTo = this.restScale + sceneRendering.dragSizeAnimationAmt;
    this.sizeAnimationProgress = 0;
  }

  private handleGlobalPointerDown = (event: FederatedPointerEvent) => {
    // While a group drag is in progress, clicking a selected object must not
    // clear the rest of the selection it is dragging along.
    if (this.scene.selection.isGroupDragActive) return;

    if (
      this.isSelected &&
      event.button === 0 &&
      !this.getBounds().containsPoint(event.global.x, event.global.y)
    ) {
      this.deselect();
    }
  };

  private handleGlobalPointerUp = (event: FederatedPointerEvent) => {
    if (this.isClientDragging && event.button === 0 && this.isOwnedByMe()) {
      this.endDrag();
    }
  };

  /** Finish a client drag: snap, commit the final move, and relinquish. */
  public endDrag() {
    this.applyClientMove(this.snapToCell(this.position));
    this.isClientDragging = false;
    this.dragOffset = null;
    this.dragSendAccumulator = 0;
    this.sizeAnimationFrom = this.scale.x;
    this.sizeAnimationTo = this.restScale;
    this.sizeAnimationProgress = 0;

    this.scene.networking.send({
      type: "relinquish",
      objectId: this.id,
    });
    this.possession = "idle";
    this.scene.selection.endGroupDrag();
  }

  /**
   * Snaps a stage-space position to the center of the nearest cell of the
   * active grid, translating through grid-local space first since hex grids
   * are offset within the stage.
   */
  private snapToCell(position: Point): Point {
    const { grid } = this.scene;
    return grid.toStageSpace(
      snapToGrid(
        grid.config.gridType,
        grid.toGridSpace(position),
        sceneRendering.gridSpaceSize,
      ),
    );
  }

  /**
   * Returns the destination for one keyboard-driven cell step in the given
   * screen-space direction. Square grids step one cell edge; hex grids move
   * to the adjacent hex and land on its center.
   */
  private getKeyboardStep(direction: HexMoveDirection): Point {
    const { gridType } = this.scene.grid.config;

    if (gridType === "square") {
      const dCol = direction === "left" ? -1 : direction === "right" ? 1 : 0;
      const dRow = direction === "up" ? -1 : direction === "down" ? 1 : 0;
      return new Point(
        this.x + dCol * sceneRendering.gridSpaceSize,
        this.y + dRow * sceneRendering.gridSpaceSize,
      );
    }

    // Matches the layout renderHex draws with, so steps land on hex centers.
    const layout = getHexLayout(gridType, sceneRendering.gridSpaceSize);
    const from = pixelToHex(this.scene.grid.toGridSpace(this.position), layout);
    const to = moveHexInDirection(from, layout, direction);

    return this.scene.grid.toStageSpace(getHexCenter(to, layout));
  }

  private onTick = (ticker: Ticker) => {
    if (this.isSelected && !this.isOwnedByOther() && !this.isClientDragging) {
      if (this.scene.input.keyboard.check("left")) {
        this.applyClientMove(this.getKeyboardStep("left"));
      }
      if (this.scene.input.keyboard.check("right")) {
        this.applyClientMove(this.getKeyboardStep("right"));
      }
      if (this.scene.input.keyboard.check("up")) {
        this.applyClientMove(this.getKeyboardStep("up"));
      }
      if (this.scene.input.keyboard.check("down")) {
        this.applyClientMove(this.getKeyboardStep("down"));
      }
    }

    this.stepMovement(ticker);

    if (this.isOwnedByMe() && this.isClientDragging) {
      const mousePosition = this.scene.input.mouse.position;
      if (mousePosition) {
        this.position = new Point(
          mousePosition.x - (this.dragOffset?.x ?? 0),
          mousePosition.y - (this.dragOffset?.y ?? 0),
        );

        this.dragSendAccumulator += ticker.deltaMS;
        if (this.dragSendAccumulator >= networking.objectDragUpdateInterval) {
          this.dragSendAccumulator = 0;
          this.scene.networking.send({
            type: "destination_change",
            objectId: this.id,
            newDestination: toSimplePoint(this.position),
            movement: "drag",
          });
        }
      }
    }

    if (this.sizeAnimationProgress !== -1) {
      this.sizeAnimationProgress = Math.min(
        1,
        this.sizeAnimationProgress +
          ticker.deltaMS / sceneRendering.dragSizeAnimationDur,
      );
      const scale = lerp(
        this.sizeAnimationFrom,
        this.sizeAnimationTo,
        this.sizeAnimationProgress,
      );
      this.scale.set(scale, scale);
      if (this.sizeAnimationProgress >= 1) {
        this.sizeAnimationProgress = -1;
      }
    }

    if (this.isSelected && this.scene.input.keyboard.check("delete")) {
      this.scene.networking.send({
        type: "destroy",
        id: this.id,
      });
      this.destroy({ children: true });
    }
  };

  private stepMovement(ticker: Ticker) {
    const target = this.localDestination
      ? { position: this.localDestination, speed: sceneRendering.moveSpeed }
      : this.serverTarget;
    if (!target) return;

    const step = target.speed * (ticker.deltaMS / 1000);
    if (getDistance(this.position, target.position) <= step) {
      this.position = target.position;
      if (this.localDestination) {
        this.localDestination = null;
        if (this.isOwnedByMe()) {
          this.scene.networking.send({
            type: "relinquish",
            objectId: this.id,
          });
          this.possession = "idle";
        }
      } else {
        this.serverTarget = null;
      }
      return;
    }

    this.position = moveTowardsPoint(this.position, target.position, step);
  }

  public override destroy(options?: DestroyOptions): void {
    this.scene?.app?.stage?.off("pointerdown", this.handleGlobalPointerDown);
    this.scene?.app?.stage?.off("pointerup", this.handleGlobalPointerUp);
    this.scene?.app?.stage?.off("pointerupoutside", this.handleGlobalPointerUp);
    this.off("pointerdown", this.handlePointerDown);
    this.scene?.app?.ticker?.remove(this.onTick);
    this.scene?.objects?.delete(this.id);

    super.destroy(options);
  }
}

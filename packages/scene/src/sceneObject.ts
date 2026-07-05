import {
  getDistance,
  lerp,
  moveTowardsPoint,
  snapToSquareGrid,
} from "@repo/utils";
import {
  Container,
  type DestroyOptions,
  type FederatedPointerEvent,
  Graphics,
  Point,
  Sprite,
  type Ticker,
} from "pixi.js";
import { gridSpaceSize, type Scene } from "./index.js";

export type SyncState = "client" | "server" | "idle";

const moveSpeed = 10;
const dragSizeAnimationAmt = 0.08;
const dragSizeAnimationDur = 60;

// TODO: Split the functionality of the SceneObject (dragging, lerping, size animation, etc)

export class SceneObject extends Container {
  public syncState: SyncState = "idle";

  public isSelected = false;
  private selectionIndicator: Graphics | null = null;

  public destination: Point | null = null;

  public isDragging = false;
  private dragOffset: Point | null = null;

  private sizeAnimationProgress = -1;
  private sizeAnimationFrom = 1;
  private sizeAnimationTo = 1;
  private restScale = 1;

  public constructor(
    private scene: Scene,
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

    this.setSize(gridSpaceSize, gridSpaceSize);
    this.restScale = this.scale.x;
    const bounds = this.getLocalBounds();
    this.pivot.set(bounds.width / 2, bounds.height / 2);
    this.position = position;

    this.eventMode = "static";

    this.scene.app.stage.on("pointerdown", this.handleGlobalPointerDown);
    this.scene.app.stage.on("pointerup", this.handleGlobalPointerUp);
    this.scene.app.stage.on("pointerupoutside", this.handleGlobalPointerUp);
    this.on("pointerdown", this.handlePointerDown);

    this.scene.app.ticker.add(this.onTick);
  }

  private handlePointerDown = (event: FederatedPointerEvent) => {
    if (event.button === 0) {
      if (this.syncState === "idle" && !this.isSelected) {
        this.isSelected = true;
        if (this.selectionIndicator) {
          this.selectionIndicator.visible = true;
        }
      }

      if (this.syncState === "idle" && !this.isDragging) {
        // TODO: request access to this sceneObject from the server
        // server should either respond with "yes" or "no here is actual position"
        // If the server responds no, call endMouseDrag and move to the server's reported position
        this.syncState = "client";
        const localPosition = event.getLocalPosition(this.scene.app.stage);
        this.isDragging = true;
        this.dragOffset = new Point(
          localPosition.x - this.x,
          localPosition.y - this.y,
        );
        this.sizeAnimationFrom = this.scale.x;
        this.sizeAnimationTo = this.restScale + dragSizeAnimationAmt;
        this.sizeAnimationProgress = 0;
      }
    }
  };

  private handleGlobalPointerDown = (event: FederatedPointerEvent) => {
    if (
      this.isSelected &&
      event.button === 0 &&
      !this.getBounds().containsPoint(event.global.x, event.global.y)
    ) {
      this.isSelected = false;
      if (this.selectionIndicator) {
        this.selectionIndicator.visible = false;
      }
    }
  };

  private handleGlobalPointerUp = (event: FederatedPointerEvent) => {
    if (this.isDragging && event.button === 0 && this.syncState === "client") {
      this.destination = snapToSquareGrid(this.position, gridSpaceSize);
      this.isDragging = false;
      this.dragOffset = null;
      this.sizeAnimationFrom = this.scale.x;
      this.sizeAnimationTo = this.restScale;
      this.sizeAnimationProgress = 0;
      this.syncState = "idle";
    }
  };

  private onTick = (ticker: Ticker) => {
    if (this.syncState === "idle" && this.isSelected && !this.isDragging) {
      if (this.scene.input.keyboard.check("left")) {
        this.handleDestinationInput(-gridSpaceSize, 0);
      }
      if (this.scene.input.keyboard.check("right")) {
        this.handleDestinationInput(gridSpaceSize, 0);
      }
      if (this.scene.input.keyboard.check("up")) {
        this.handleDestinationInput(0, -gridSpaceSize);
      }
      if (this.scene.input.keyboard.check("down")) {
        this.handleDestinationInput(0, gridSpaceSize);
      }
    }

    if (this.destination) {
      if (getDistance(this.destination, this.position) < moveSpeed) {
        this.position = this.destination;
        this.destination = null;
        if (this.syncState === "client") {
          this.syncState = "idle";
        }
      } else {
        this.position = moveTowardsPoint(
          this.position,
          this.destination,
          ticker.deltaTime * moveSpeed,
        );
      }
    }

    if (this.syncState === "client" && this.isDragging) {
      const mousePosition = this.scene.input.mouse.position;
      if (mousePosition) {
        this.position = {
          x: mousePosition.x - (this.dragOffset?.x ?? 0),
          y: mousePosition.y - (this.dragOffset?.y ?? 0),
        };
      }
    }

    if (this.syncState === "idle") {
      // TODO: read from the server update buffer to check if the scene object gets claimed by the server
    }

    if (this.syncState === "server") {
      // TODO: read from the server update buffer and lerp to a new position if needed
      // If the update buffer says that the object is now idle, update it
    }

    if (this.sizeAnimationProgress !== -1) {
      this.sizeAnimationProgress = Math.min(
        1,
        this.sizeAnimationProgress + ticker.deltaMS / dragSizeAnimationDur,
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
      this.destroy({ children: true });
      // TODO: send to the server
    }
  };

  private handleDestinationInput(deltaX: number, deltaY: number) {
    if (this.destination) return;
    // TODO: validate the destination update request with the server
    this.destination = new Point(this.x + deltaX, this.y + deltaY);
    this.syncState = "client";
  }

  public override destroy(options?: DestroyOptions): void {
    this.scene.app.stage.off("pointerdown", this.handleGlobalPointerDown);
    this.scene.app.stage.off("pointerup", this.handleGlobalPointerUp);
    this.scene.app.stage.off("pointerupoutside", this.handleGlobalPointerUp);
    this.off("pointerdown", this.handlePointerDown);
    this.scene.app.ticker.remove(this.onTick);

    super.destroy(options);
  }
}

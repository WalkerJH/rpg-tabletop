import { type Posession, toSimplePoint } from "@repo/sharedTypes";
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
import { networking, sceneRendering } from "./constants.js";
import type { ClientScene } from "./index.js";

export class ClientSceneObject extends Container {
  public posession: Posession = "idle";

  public isSelected = false;
  private selectionIndicator: Graphics | null = null;

  public destination: Point | null = null;

  public isDragging = false;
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
  }

  private updateDestination(newDestination: Point) {
    if (this.destination) return;
    this.scene.networking.sendMessage({
      type: "destination_change",
      objectId: this.id,
      newDestination: toSimplePoint(newDestination),
    });
    this.destination = newDestination;
    this.posession = "client";
  }

  private handlePointerDown = (event: FederatedPointerEvent) => {
    if (event.button === 0) {
      if (this.posession === "idle" && !this.isSelected) {
        this.isSelected = true;
        if (this.selectionIndicator) {
          this.selectionIndicator.visible = true;
        }
      }

      if (this.posession === "idle" && !this.isDragging) {
        this.scene.networking.sendMessage({
          type: "claim",
          objectId: this.id,
        });
        this.posession = "client";
        const localPosition = event.getLocalPosition(this.scene.app.stage);
        this.isDragging = true;
        this.dragOffset = new Point(
          localPosition.x - this.x,
          localPosition.y - this.y,
        );
        this.sizeAnimationFrom = this.scale.x;
        this.sizeAnimationTo =
          this.restScale + sceneRendering.dragSizeAnimationAmt;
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
    if (this.isDragging && event.button === 0 && this.posession === "client") {
      this.updateDestination(
        snapToSquareGrid(this.position, sceneRendering.gridSpaceSize),
      );
      this.isDragging = false;
      this.dragOffset = null;
      this.dragSendAccumulator = 0;
      this.sizeAnimationFrom = this.scale.x;
      this.sizeAnimationTo = this.restScale;
      this.sizeAnimationProgress = 0;

      this.scene.networking.sendMessage({
        type: "relinquish",
        objectId: this.id,
      });
      this.posession = "idle";
    }
  };

  private onTick = (ticker: Ticker) => {
    if (this.posession === "idle" && this.isSelected && !this.isDragging) {
      if (this.scene.input.keyboard.check("left")) {
        this.updateDestination(
          new Point(this.x - sceneRendering.gridSpaceSize, this.y),
        );
      }
      if (this.scene.input.keyboard.check("right")) {
        this.updateDestination(
          new Point(this.x + sceneRendering.gridSpaceSize, this.y),
        );
      }
      if (this.scene.input.keyboard.check("up")) {
        this.updateDestination(
          new Point(this.x, this.y - sceneRendering.gridSpaceSize),
        );
      }
      if (this.scene.input.keyboard.check("down")) {
        this.updateDestination(
          new Point(this.x, this.y + sceneRendering.gridSpaceSize),
        );
      }
    }

    if (this.destination) {
      if (
        getDistance(this.destination, this.position) < sceneRendering.moveSpeed
      ) {
        this.position = this.destination;
        this.destination = null;
        if (this.posession === "client") {
          this.posession = "idle";
        }
      } else {
        const distanceToMove = ticker.deltaTime * sceneRendering.moveSpeed;
        this.position = moveTowardsPoint(
          this.position,
          this.destination,
          distanceToMove,
        );
      }
    }

    if (this.posession === "client" && this.isDragging) {
      const mousePosition = this.scene.input.mouse.position;
      if (mousePosition) {
        this.position = new Point(
          mousePosition.x - (this.dragOffset?.x ?? 0),
          mousePosition.y - (this.dragOffset?.y ?? 0),
        );

        this.dragSendAccumulator += ticker.deltaMS;
        if (this.dragSendAccumulator >= networking.objectDragUpdateInterval) {
          this.dragSendAccumulator = 0;
          this.scene.networking.sendMessage({
            type: "destination_change",
            objectId: this.id,
            newDestination: toSimplePoint(this.position),
          });
        }
      }
    }

    if (this.posession === "idle") {
      // TODO: check if the scene object has been claimed by the server. If yes, set posession to Server
    }

    if (this.posession === "server") {
      // TODO: set destination if the server update set it
      // TODO: if the server says that the object is now idle, update it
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
      this.destroy({ children: true });
      // TODO: send update to the server
    }
  };

  public override destroy(options?: DestroyOptions): void {
    this.scene?.app?.stage?.off("pointerdown", this.handleGlobalPointerDown);
    this.scene?.app?.stage?.off("pointerup", this.handleGlobalPointerUp);
    this.scene?.app?.stage?.off("pointerupoutside", this.handleGlobalPointerUp);
    this.off("pointerdown", this.handlePointerDown);
    this.scene?.app?.ticker?.remove(this.onTick);

    super.destroy(options);
  }
}

import { Container, Graphics } from "pixi.js";
import { sceneRendering } from "./constants.js";
import type { ClientScene } from "./index.js";

export class SquareGrid extends Container {
  private graphics = new Graphics();

  public constructor(private scene: ClientScene) {
    super();

    this.addChild(this.graphics);
    this.render();
  }

  private render() {
    const { numCols, numRows } = this.scene.gridConfig;
    const gridSpaceSize = sceneRendering.gridSpaceSize;
    const gridWidth = gridSpaceSize * numCols;
    const gridHeight = gridSpaceSize * numRows;

    this.graphics.clear();

    for (let x = 0; x <= gridWidth; x += gridSpaceSize) {
      this.graphics.moveTo(x, 0).lineTo(x, gridHeight);
    }

    for (let y = 0; y <= gridHeight; y += gridSpaceSize) {
      this.graphics.moveTo(0, y).lineTo(gridWidth, y);
    }

    this.graphics.stroke({ color: "#979797", pixelLine: true });
  }
}

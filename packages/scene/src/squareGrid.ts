import { Container, Graphics } from "pixi.js";

export class SquareGrid extends Container {
  private graphics = new Graphics();

  public updateConfiguration(update: {
    gridSpaceSize?: number;
    gridWidth?: number;
    gridHeight?: number;
  }) {
    if (update.gridSpaceSize) this.gridSpaceSize = update.gridSpaceSize;
    if (update.gridWidth) this.gridWidth = update.gridWidth;
    if (update.gridHeight) this.gridHeight = update.gridHeight;

    this.render();
  }

  public constructor(
    private gridSpaceSize: number,
    private gridWidth: number,
    private gridHeight: number,
  ) {
    super();

    this.addChild(this.graphics);
    this.render();
  }

  private render() {
    const { gridSpaceSize, gridWidth, gridHeight } = this;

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

import type { Application, Point } from "pixi.js";

export class Mouse {
  public position: Point | null = null;

  public constructor(app: Application) {
    app.stage.on("pointermove", (event) => {
      const localPosition = event.getLocalPosition(app.stage);
      this.position = localPosition;
    });
  }
}

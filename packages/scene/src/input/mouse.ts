import type { Application, FederatedPointerEvent, Point } from "pixi.js";

export class Mouse {
  public position: Point | null = null;
  private readonly app: Application;
  private readonly handlePointerMove: (event: FederatedPointerEvent) => void;

  public constructor(app: Application) {
    this.app = app;
    this.handlePointerMove = (event) => {
      const localPosition = event.getLocalPosition(this.app.stage);
      this.position = localPosition;
    };
    this.app.stage.on("pointermove", this.handlePointerMove);
  }

  public cleanUp() {
    this.app.stage.off("pointermove", this.handlePointerMove);
  }
}

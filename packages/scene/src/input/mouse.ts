import type { Application, FederatedPointerEvent, Point } from "pixi.js";

export type SceneMouseClickCallback = (event: FederatedPointerEvent) => void;

export class Mouse {
  public position: Point | null = null;
  private readonly app: Application;
  private readonly boundPointerMove: (event: FederatedPointerEvent) => void;
  private readonly boundClick: (event: FederatedPointerEvent) => void;

  private onClickListeners: Record<string, SceneMouseClickCallback> = {};

  public constructor(app: Application) {
    this.app = app;
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundClick = this.handleClick.bind(this);
    this.app.stage.on("pointermove", this.boundPointerMove);
    this.app.stage.on("click", this.boundClick);
    this.app.stage.on("rightclick", this.boundClick);
  }

  public addOnClickListener(callback: SceneMouseClickCallback): string {
    const id = crypto.randomUUID();
    this.onClickListeners[id] = callback;
    return id;
  }

  public removeOnClickListener(id: string) {
    delete this.onClickListeners[id];
  }

  private handlePointerMove(event: FederatedPointerEvent) {
    const localPosition = event.getLocalPosition(this.app.stage);
    this.position = localPosition;
  }

  private handleClick(event: FederatedPointerEvent) {
    Object.values(this.onClickListeners).forEach((listener) => {
      listener(event);
    });
  }

  public cleanUp() {
    this.app.stage.off("pointermove", this.boundPointerMove);
    this.app.stage.off("click", this.boundClick);
    this.app.stage.off("rightclick", this.boundClick);
    for (const id of Object.keys(this.onClickListeners)) {
      delete this.onClickListeners[id];
    }
  }
}

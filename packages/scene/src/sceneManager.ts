import type {
  ClientSceneEvent,
  GridConfig,
  ServerSceneEvent,
} from "@repo/sharedTypes";
import { snapToGrid } from "@repo/utils";
import { toSimplePoint } from "@repo/validation";
import { Assets, Point, type Texture } from "pixi.js";
import { Camera } from "./camera.js";
import { ClientSceneObject } from "./clientSceneObject.js";
import {
  defaultGridConfig,
  imageAssetPaths,
  sceneRendering,
} from "./constants.js";
import { createApplication } from "./createApplication.js";
import { Grid } from "./grid/grid.js";
import { sceneEvents } from "./index.js";
import { Keyboard } from "./input/keyboard.js";
import { Mouse } from "./input/mouse.js";
import { SelectionManager } from "./selection/selectionManager.js";
import type { ClientScene, ServerEventSource } from "./types.js";

/** Owns the scene's state and implements its operations. */
export class SceneManager {
  public scene: ClientScene | null = null;
  private cleanUpApplication: (() => void) | null = null;

  public constructor(
    private networking: ServerEventSource<ServerSceneEvent, ClientSceneEvent>,
  ) {}

  /** Initialize the Pixi scene. */
  public async init(element: HTMLElement): Promise<ClientScene> {
    if (this.scene) {
      throw new Error("Scene is already initialized");
    }

    const { app, cleanUp } = await createApplication(element);
    this.cleanUpApplication = cleanUp;

    const mouse = new Mouse(app);
    const keyboard = new Keyboard({
      up: ["ArrowUp", "w"],
      left: ["ArrowLeft", "a"],
      down: ["ArrowDown", "s"],
      right: ["ArrowRight", "d"],
      delete: ["Delete", "Backspace"],
    });

    const imageAssets = (await Assets.load(
      Object.values(imageAssetPaths),
    )) as Record<string, Texture>;

    const camera = new Camera(app);

    const objects = new Map<string, ClientSceneObject>();

    const grid = new Grid(defaultGridConfig);

    const selection = new SelectionManager({ app, objects, mouse });

    const scene: ClientScene = {
      app,
      input: {
        mouse,
        keyboard,
      },
      networking: this.networking,
      camera,
      imageAssets,
      objects,
      grid,
      selection,
    };

    this.scene = scene;

    app.stage.addChild(scene.grid);

    return scene;
  }

  /** Create a new object in the scene. */
  public createSceneObject(
    imagePath: string,
    clientX: number,
    clientY: number,
  ): void {
    const scene = this.scene;
    if (!scene) return;

    const canvasRect = scene.app.canvas.getBoundingClientRect();
    const stagePosition = scene.app.stage.toLocal(
      new Point(clientX - canvasRect.left, clientY - canvasRect.top),
    );

    const snappedPosition = scene.grid.toStageSpace(
      snapToGrid(
        scene.grid.config.gridType,
        scene.grid.toGridSpace(stagePosition),
        sceneRendering.gridSpaceSize,
      ),
    );

    const id = crypto.randomUUID();

    scene.app.stage.addChild(
      new ClientSceneObject(scene, id, snappedPosition, imagePath),
    );

    scene.networking.send({
      type: "create",
      id,
      object: {
        position: toSimplePoint(snappedPosition),
        imagePath,
        possession: "idle",
      },
    });

    sceneEvents.emit("objectCreated", id);
  }

  public setGridConfig(gridConfig: GridConfig): void {
    const scene = this.scene;
    if (!scene) return;
    if (!scene.grid.apply(gridConfig)) return;

    scene.networking.send({
      type: "grid_config_change",
      gridConfig,
    });
  }

  public getGridConfig(): GridConfig {
    return this.scene?.grid.config ?? defaultGridConfig;
  }

  /** Tear down the client-side scene setup. */
  public cleanUpScene(): void {
    const scene = this.scene;
    if (!scene) return;

    scene.input.mouse.cleanUp();
    scene.input.keyboard.cleanUp();
    scene.camera.cleanUp();
    scene.selection.cleanUp();

    this.cleanUpApplication?.();
    this.cleanUpApplication = null;

    scene.app.canvas.remove();
    scene.app.destroy(true, { children: true, texture: true });

    this.scene = null;
  }
}

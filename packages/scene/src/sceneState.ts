import type { GridConfig } from "@repo/sharedTypes";
import { snapToGrid } from "@repo/utils";
import { toSimplePoint } from "@repo/validation";
import { Assets, Point, type Texture } from "pixi.js";
import { Camera } from "./camera.js";
import { ClientNetworkManager } from "./clientNetworkManager.js";
import { ClientSceneObject } from "./clientSceneObject.js";
import {
  defaultGridConfig,
  imageAssetPaths,
  sceneRendering,
} from "./constants.js";
import { createApplication } from "./createApplication.js";
import { sceneEvents } from "./events.js";
import { Grid } from "./grid.js";
import { Keyboard } from "./input/keyboard.js";
import { Mouse } from "./input/mouse.js";
import { ServerUpdateHandler } from "./serverUpdateHandler.js";
import type { ClientScene } from "./types.js";

/** Owns the scene's state and implements its operations. */
export class SceneState {
  private scene: ClientScene | null = null;
  private cleanUpApplication: (() => void) | null = null;
  private serverUpdateHandler: ServerUpdateHandler | null = null;

  /** Initialize the Pixi scene. */
  public async initScene(element: HTMLElement): Promise<ClientScene> {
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

    const networking = new ClientNetworkManager();

    const camera = new Camera(app);

    const objects = new Map<string, ClientSceneObject>();

    const gridRenderer = new Grid(defaultGridConfig);

    const scene: ClientScene = {
      app,
      input: {
        mouse,
        keyboard,
      },
      networking,
      camera,
      imageAssets,
      objects,
      grid: {
        renderer: gridRenderer,
        get config() {
          return gridRenderer.config;
        },
        updateConfig: (gridConfig) => this.applyGridConfig(gridConfig),
      },
    };

    this.scene = scene;

    app.stage.addChild(scene.grid.renderer);

    this.serverUpdateHandler = new ServerUpdateHandler(scene);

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

    const snappedPosition = scene.grid.renderer.toStageSpace(
      snapToGrid(
        scene.grid.config.gridType,
        scene.grid.renderer.toGridSpace(stagePosition),
        sceneRendering.gridSpaceSize,
      ),
    );

    const id = crypto.randomUUID();

    scene.app.stage.addChild(
      new ClientSceneObject(scene, id, snappedPosition, imagePath),
    );

    scene.networking.sendMessage({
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

  /**
   * Apply a grid configuration update to the scene, emitting an event so
   * consumers can react. Returns whether scene state changed; `false` means
   * the scene is not initialized or the configuration was equal (no-op).
   */
  private applyGridConfig(gridConfig: GridConfig): boolean {
    const scene = this.scene;
    if (!scene?.grid.renderer.applyConfig(gridConfig)) return false;

    sceneEvents.emit("gridConfigChanged", scene.grid.config);
    return true;
  }

  public setGridConfig(gridConfig: GridConfig): void {
    const scene = this.scene;
    if (!scene) return;
    if (!this.applyGridConfig(gridConfig)) return;

    scene.networking.sendMessage({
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
    scene.networking.cleanUp();
    this.serverUpdateHandler?.cleanUp();
    this.serverUpdateHandler = null;

    this.cleanUpApplication?.();
    this.cleanUpApplication = null;

    scene.app.canvas.remove();
    scene.app.destroy(true, { children: true, texture: true });

    this.scene = null;
  }
}

import { Application } from "pixi.js";

let hostElement: HTMLElement | null = null;
let handleContextMenu: ((e: MouseEvent) => void) | null = null;
let cleanUp: (() => void) | null = null;

/**
 * Create and set up the Pixi application using the given element.
 */
export const createApplication = async (element: HTMLElement) => {
  hostElement = element;

  handleContextMenu = (e) => {
    e.preventDefault();
  };

  element.addEventListener("contextmenu", handleContextMenu);

  cleanUp = () => {
    if (!hostElement || !handleContextMenu) return;

    hostElement.removeEventListener("contextmenu", handleContextMenu);
    hostElement = null;
    handleContextMenu = null;
    cleanUp = null;
  };

  const app = new Application();
  await app.init({
    background: "black",
    antialias: true,
    resizeTo: element,
  });
  element.appendChild(app.canvas);
  app.stage.eventMode = "static";

  return {
    app,
    cleanUp,
  };
};

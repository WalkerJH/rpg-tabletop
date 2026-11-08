import type { GridConfig } from "@repo/sharedTypes";

/** Constants related to client/server network communication. */
export const networking = {
  objectDragUpdateInterval: 100,
  /** WebSocket URL used when no server URL is provided. */
  defaultServerUrl: "ws://localhost:8080",
  /** Base delay for the first reconnect attempt, in milliseconds. */
  reconnectBaseDelayMs: 500,
  /** Upper bound for the exponential reconnect backoff, in milliseconds. */
  reconnectMaxDelayMs: 8000,
  /** Maximum number of client messages held in the outbox while disconnected. */
  outboxLimit: 128,
  /** Maximum number of inbound messages buffered until a listener subscribes. */
  inboundEventBufferLimit: 128,
};

/** Constants related to client-side scene rendering and animation. */
export const sceneRendering = {
  /**
   * Size of a single grid space: the edge length of square cells, and the
   * inner (flat-to-flat) diameter of hex cells, so that objects sized to the
   * grid space fit within a hex's flats.
   */
  gridSpaceSize: 100,
  /** Default number of grid rows. */
  defaultGridRows: 10,
  /** Default number of grid columns. */
  defaultGridCols: 10,
  /** Keyboard movement speed in pixels per second. */
  moveSpeed: 600,
  /** Upper bound for drag catch-up speed, in pixels per second. */
  dragMaxSpeed: 3000,
  /** Growth factor while dragging an object. */
  dragSizeAnimationAmt: 0.08,
  /** Drag grow/shrink animation duration. */
  dragSizeAnimationDur: 60,
  /** Minimum camera zoom factor. */
  minZoom: 0.25,
  /** Maximum camera zoom factor. */
  maxZoom: 4,
  /** Wheel deltaY to zoom-factor multiplier. */
  wheelZoomSpeed: 0.0015,
  /** Zoom easing rate; higher eases faster. */
  zoomSmoothness: 12,
  /** Pan easing rate; higher feels snappier. */
  panSmoothness: 20,
  /** Drag-to-select marquee outline and fill color. */
  selectionRectColor: 0xffffff,
  /** Drag-to-select marquee fill opacity. */
  selectionRectFillAlpha: 0.08,
  /** Drag-to-select marquee outline width in screen pixels. */
  selectionRectStrokeWidth: 2,
};

/** The default grid configuration on first load. */
export const defaultGridConfig: GridConfig = {
  gridType: "square",
  numRows: 10,
  numCols: 10,
};

/** Asset paths for scene elements. */
const imageAssetsBasePath = "sceneImageAssets";
export const imageAssetPaths = {
  person: `${imageAssetsBasePath}/person.svg`,
  circle: `${imageAssetsBasePath}/circle.svg`,
  circleSmall: `${imageAssetsBasePath}/circle-small.svg`,
};

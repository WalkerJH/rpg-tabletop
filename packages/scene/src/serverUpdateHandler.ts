import type { ServerEvent } from "@repo/sharedTypes";
import type { Ticker } from "pixi.js";
import type { SceneReconciler } from "./sceneReconciler.js";
import type { ServerEventSource } from "./types.js";

/**
 * Buffers server events as they arrive and applies them in one batch on every
 * app tick, so per-object updates coalesce at frame rate instead of at
 * message rate.
 */
export class ServerUpdateHandler {
  private initialized = false;
  private pendingEvents: ServerEvent[] = [];
  private unsubscribe: (() => void) | null = null;

  public constructor(
    private network: ServerEventSource,
    private reconciler: SceneReconciler,
    private ticker: Ticker,
  ) {}

  /** Start buffering server events and applying them on every tick. */
  public init(): void {
    if (this.initialized) {
      throw new Error("Update handler is already initialized");
    }

    this.unsubscribe = this.network.onEvent((event) => {
      this.pendingEvents.push(event);
    });
    this.ticker.add(this.applyPendingEvents);
    this.initialized = true;
  }

  private applyPendingEvents = () => {
    if (this.pendingEvents.length === 0) return;
    const events = this.pendingEvents.splice(0, this.pendingEvents.length);
    this.reconciler.apply(events);
  };

  public cleanUp(): void {
    if (!this.initialized) return;
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.ticker.remove(this.applyPendingEvents);
    this.pendingEvents.length = 0;
    this.initialized = false;
  }
}

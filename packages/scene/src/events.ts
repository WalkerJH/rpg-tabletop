import type { GridConfig } from "@repo/sharedTypes";

type EventListener<T> = (payload: T) => void;

/**
 * Minimal strongly-typed publish/subscribe emitter. The scene uses it to
 * notify consumers (such as the React layer) about changes without coupling
 * them to Pixi internals.
 */
export class SceneEventEmitter<Events extends Record<string, unknown>> {
  private listeners = new Map<keyof Events, Set<EventListener<never>>>();

  /** Subscribe to an event. Returns an unsubscribe function. */
  public on<K extends keyof Events>(
    event: K,
    listener: EventListener<Events[K]>,
  ): () => void {
    let eventListeners = this.listeners.get(event);
    if (!eventListeners) {
      eventListeners = new Set();
      this.listeners.set(event, eventListeners);
    }
    eventListeners.add(listener as EventListener<never>);
    return () => {
      this.off(event, listener);
    };
  }

  public off<K extends keyof Events>(
    event: K,
    listener: EventListener<Events[K]>,
  ): void {
    this.listeners.get(event)?.delete(listener as EventListener<never>);
  }

  public emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    for (const listener of this.listeners.get(event) ?? []) {
      (listener as EventListener<Events[K]>)(payload);
    }
  }

  public removeAllListeners(): void {
    this.listeners.clear();
  }
}

/** Events the scene emits for consumers such as the React layer. */
export type SceneEvents = {
  /** Emitted after the grid configuration changed locally or via the server. */
  gridConfigChanged: GridConfig;
  /** Emitted with the id of a locally created scene object. */
  objectCreated: string;
};

export const sceneEvents = new SceneEventEmitter<SceneEvents>();

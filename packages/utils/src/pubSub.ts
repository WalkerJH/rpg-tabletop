type EventListener<T> = (payload: T) => void;

/**
 * Minimal strongly-typed publish/subscribe emitter.
 */
export class PubSub<Events extends Record<string, unknown>> {
  private listeners = new Map<keyof Events, Set<EventListener<never>>>();

  /** Subscribe to an event. Returns an unsubscribe function. */
  public on<K extends keyof Events>(
    event: K,
    listener: EventListener<Events[K]>,
  ): () => void {
    const eventListeners = this.listeners.get(event) ?? new Set();
    this.listeners.set(event, eventListeners);
    eventListeners.add(listener as EventListener<never>);
    return () => {
      eventListeners.delete(listener as EventListener<never>);
    };
  }

  public emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    for (const listener of this.listeners.get(event) ?? []) {
      (listener as EventListener<Events[K]>)(payload);
    }
  }
}

type EventListener<T> = (payload: T) => void;

/** Minimal strongly-typed publish/subscribe emitter. */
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
      try {
        (listener as EventListener<Events[K]>)(payload);
      } catch (error) {
        // Isolate listener failures so one bad listener cannot break dispatch.
        console.error(
          `Event listener for "${String(event)}" threw an error`,
          error,
        );
      }
    }
  }

  /** Whether any listener is subscribed to the event. */
  public hasListeners<K extends keyof Events>(event: K): boolean {
    return (this.listeners.get(event)?.size ?? 0) > 0;
  }

  /** Remove every listener for every event. */
  public removeAllListeners(): void {
    this.listeners.clear();
  }
}

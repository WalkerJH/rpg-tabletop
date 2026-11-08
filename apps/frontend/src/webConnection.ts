import type { ServerEventSource } from "@repo/network";
import { PubSub } from "@repo/utils";

type WebConnectionEvents = {
  changed: ServerEventSource | null;
};

const events = new PubSub<WebConnectionEvents>();

let current: ServerEventSource | null = null;

/**
 * The app's shared connection to the server. Scene and non-scene consumers
 * (e.g. chat) alike hook into the same instance, whatever its lifetime.
 */
export const webConnection = {
  /** The current connection, or null before one is opened. */
  get: (): ServerEventSource | null => current,
  /** Register the active connection, or null while torn down. */
  set: (connection: ServerEventSource | null) => {
    current = connection;
    events.emit("changed", connection);
  },
  /** Subscribe to connection changes; returns an unsubscribe function. */
  onChange: (
    listener: (connection: ServerEventSource | null) => void,
  ): (() => void) => events.on("changed", listener),
};

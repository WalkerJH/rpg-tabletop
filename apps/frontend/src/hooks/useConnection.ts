import type { ServerEventSource } from "@repo/network";
import { useCallback, useSyncExternalStore } from "react";
import { webConnection } from "../webConnection";

/**
 * Subscribe to the app's shared server connection. Returns null while no
 * connection is open, and re-renders whenever the active connection changes.
 */
export const useConnection = (): ServerEventSource | null => {
  const subscribe = useCallback(
    (onStoreChange: () => void) => webConnection.onChange(onStoreChange),
    [],
  );

  return useSyncExternalStore(subscribe, webConnection.get);
};

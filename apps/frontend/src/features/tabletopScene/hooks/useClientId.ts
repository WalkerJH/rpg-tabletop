import type { ClientWebsocketManager } from "@repo/network";
import type { ClientSceneEvent, ServerSceneEvent } from "@repo/sharedTypes";
import { type RefObject, useEffect, useState } from "react";

/**
 * Track the client ID assigned by the backend via the `welcome` event.
 *
 * Initialized from the websocket manager so an ID received before this
 * hook subscribed (e.g. replayed from the inbound buffer) is not missed.
 */
export const useClientId = (
  websocketManagerRef: RefObject<
    ClientWebsocketManager<ServerSceneEvent, ClientSceneEvent>
  >,
): string | null => {
  const [clientId, setClientId] = useState<string | null>(
    () => websocketManagerRef.current?.getClientId() ?? null,
  );

  useEffect(() => {
    const websocketManager = websocketManagerRef.current;
    if (!websocketManager) return;

    setClientId(websocketManager.getClientId());

    return websocketManager.onEvent((event) => {
      if (event.type !== "welcome") return;
      setClientId(event.clientId);
    });
  }, [websocketManagerRef]);

  return clientId;
};

import type { ClientWebsocketManager } from "@repo/network";
import type { ClientSceneEvent, ServerEvent } from "@repo/sharedTypes";
import { type RefObject, useEffect, useState } from "react";

export type ChatMessage = {
  id: string;
  senderId: string;
  content: string;
};

/**
 * Subscribe to chat messages from the websocket connection.
 */
export const useChatLog = (
  websocketManagerRef: RefObject<
    ClientWebsocketManager<ServerEvent, ClientSceneEvent>
  >,
): ChatMessage[] => {
  const [chatLog, setChatLog] = useState<ChatMessage[]>([]);

  useEffect(() => {
    const websocketManager = websocketManagerRef.current;
    if (!websocketManager) return;

    return websocketManager.onEvent((event) => {
      if (event.type !== "chat") return;
      setChatLog((previous) => [
        { id: event.id, senderId: event.senderId, content: event.content },
        ...previous,
      ]);
    });
  }, [websocketManagerRef]);

  return chatLog;
};

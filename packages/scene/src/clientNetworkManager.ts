import type { ClientSceneEvent, ServerEvent } from "@repo/sharedTypes";

export class ClientNetworkManager {
  public clientId: string | null = null;

  private serverEventBuffer: ServerEvent[] = [];

  private ws: WebSocket;

  public constructor() {
    this.ws = new WebSocket("ws://localhost:8080");
    this.ws.onopen = () => console.log("WebSocket connected");
    this.ws.onmessage = (wsEvent) => {
      try {
        const parsed = JSON.parse(String(wsEvent.data)) as ServerEvent;
        this.serverEventBuffer.push(parsed);
      } catch {
        /* Ignore malformed messages. */
      }
    };
  }

  public sendMessage(message: ClientSceneEvent) {
    if (this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(message));
  }

  /** Remove and return all server events received since the last tick. */
  public consumeEvents(): ServerEvent[] {
    if (this.serverEventBuffer.length === 0) return [];
    return this.serverEventBuffer.splice(0, this.serverEventBuffer.length);
  }

  public cleanUp() {
    this.serverEventBuffer.length = 0;
    this.ws.close();
  }
}

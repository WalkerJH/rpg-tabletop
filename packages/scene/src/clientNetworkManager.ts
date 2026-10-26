import type { SceneEvent } from "@repo/sharedTypes";

export type BufferedSceneEvent = {
  sceneEvent: SceneEvent;
  timestamp: number;
};

export class ClientNetworkManager {
  public clientId: string;

  private ws: WebSocket;

  public eventsBuffer: BufferedSceneEvent[] = [];

  public constructor() {
    this.clientId = crypto.randomUUID();

    this.ws = new WebSocket("ws://localhost:8080");
    this.ws.onopen = () => console.log("WebSocket connected");
    this.ws.onmessage = (wsEvent) => {
      try {
        const parsed = JSON.parse(String(wsEvent.data)) as SceneEvent;
        this.eventsBuffer.push({
          sceneEvent: parsed,
          timestamp: performance.now(),
        });
      } catch {
        /* ignore malformed messages */
      }
    };
  }

  public sendMessage(message: SceneEvent) {
    if (this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        ...message,
        clientId: this.clientId,
      }),
    );
  }

  public cleanUp() {
    this.ws.close();
  }
}

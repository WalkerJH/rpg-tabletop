import type { ClientSceneEvent, ServerSceneState } from "@repo/sharedTypes";

export class ClientNetworkManager {
  public clientId: string | null = null;

  public serverStateBuffer: ServerSceneState[] = [];

  private ws: WebSocket;

  public constructor() {
    this.ws = new WebSocket("ws://localhost:8080");
    this.ws.onopen = () => console.log("WebSocket connected");
    this.ws.onmessage = (wsEvent) => {
      try {
        const parsed = JSON.parse(String(wsEvent.data)) as ServerSceneState;
        this.serverStateBuffer.push(parsed);
      } catch {
        /* ignore malformed messages */
      }
    };
  }

  public sendMessage(message: ClientSceneEvent) {
    if (this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        ...message,
        clientId: this.clientId,
      }),
    );
  }

  public cleanUp() {
    this.serverStateBuffer.length = 0;
    this.ws.close();
  }
}

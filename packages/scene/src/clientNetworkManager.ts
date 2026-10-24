import type { SceneEvent } from "@repo/sharedTypes";

export type SceneWebsocketCallback = (message: unknown) => void;

export class ClientNetworkManager {
  public clientId: string;

  private listeners: Record<string, SceneWebsocketCallback> = {};
  private ws: WebSocket;

  public constructor() {
    this.clientId = crypto.randomUUID();

    this.ws = new WebSocket("ws://localhost:8080");
    this.ws.onopen = () => console.log("WebSocket connected");
    this.ws.onmessage = (e) => {
      Object.values(this.listeners).forEach((listener) => {
        listener(e.data);
      });
    };
  }

  public addListener(callback: SceneWebsocketCallback): string {
    const id = crypto.randomUUID();
    this.listeners[id] = callback;
    return id;
  }

  public removeListener(id: string) {
    delete this.listeners[id];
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
    for (const id of Object.keys(this.listeners)) {
      delete this.listeners[id];
    }

    this.ws.close();
  }
}

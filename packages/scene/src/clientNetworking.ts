export type SceneWebsocketCallback = (message: unknown) => void;

export class ClientNetworking {
  private listeners: Record<string, SceneWebsocketCallback> = {};
  private ws: WebSocket;

  public constructor() {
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

  public cleanUp() {
    for (const id of Object.keys(this.listeners)) {
      delete this.listeners[id];
    }

    this.ws.close();
  }
}

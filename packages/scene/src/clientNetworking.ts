export type SceneWebsocketCallback = (message: unknown) => void;

export class ClientNetworking {
  private listeners: Record<string, SceneWebsocketCallback> = {};

  public constructor() {
    const ws = new WebSocket("ws://localhost:8080");
    ws.onopen = () => console.log("WebSocket connected");
    ws.onmessage = (e) => console.log("WebSocket message:", e.data);
  }

  public addListner = (callback: SceneWebsocketCallback): string => {
    const id = crypto.randomUUID();
    this.listeners[id] = callback;
    return id;
  };
}

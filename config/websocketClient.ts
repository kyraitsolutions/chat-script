/* eslint-disable @typescript-eslint/no-explicit-any -- server events are loosely typed JSON */
type WsEvent = { event?: string; data?: any };

/**
 * Live connection to the Kyra API. Reconnects with a growing delay (3s → 60s max), so a
 * server restart doesn't make every open chat retry every few seconds.
 */
class WebSocketClient {
  private socket: WebSocket | null = null;
  private url: string;
  private retryMs = 3000;
  private shouldReconnect = true;
  private timer: ReturnType<typeof setTimeout> | null = null;
  /** Sent while not connected (e.g. a lead): delivered as soon as the connection opens. */
  private queue: string[] = [];

  constructor(url: string) {
    this.url = url;
  }

  connect(onMessage: (data: WsEvent) => void) {
    if (!this.shouldReconnect) return;
    this.socket = new WebSocket(this.url);

    this.socket.onopen = () => {
      this.retryMs = 3000;
      this.queue.splice(0).forEach((msg) => this.socket?.send(msg));
    };

    this.socket.onmessage = (event) => {
      try {
        onMessage(JSON.parse(event.data));
      } catch {
        /* not JSON: ignore */
      }
    };

    this.socket.onclose = () => {
      if (!this.shouldReconnect) return;
      this.timer = setTimeout(() => this.connect(onMessage), this.retryMs);
      this.retryMs = Math.min(this.retryMs * 2, 60000);
    };
  }

  send(payload: Record<string, unknown>) {
    const msg = JSON.stringify(payload);
    if (this.socket && this.socket.readyState === WebSocket.OPEN) this.socket.send(msg);
    else if (this.queue.length < 20) this.queue.push(msg);
  }

  close() {
    this.shouldReconnect = false;
    if (this.timer) clearTimeout(this.timer);
    this.socket?.close();
  }
}

export default WebSocketClient;

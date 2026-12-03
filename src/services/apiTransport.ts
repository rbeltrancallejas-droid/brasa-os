import type { BusMessage, Transport } from "@/shared/realtime";
import { getStoredToken, getWsBaseUrl, httpClient } from "./httpClient";

export function createApiTransport(): Transport {
  const id = crypto.randomUUID();
  let socket: WebSocket | null = null;

  return {
    id,

    async send(message: BusMessage): Promise<void> {
      if (message.kind === "event") {
        await httpClient.post("/events", { from: id, event: message.event });
        return;
      }
      if (message.kind === "sign-out-others") {
        await httpClient.post("/auth/sign-out-others", { from: id });
      }
    },

    subscribe(handler: (message: BusMessage) => void): void {
      if (typeof window === "undefined" || typeof WebSocket === "undefined") return;

      const token = getStoredToken();
      const wsBase = getWsBaseUrl().replace(/^http/, "ws");
      const query = token ? `?token=${encodeURIComponent(token)}` : "";

      try {
        socket = new WebSocket(`${wsBase}/ws${query}`);
        socket.onmessage = (e: MessageEvent<string>) => {
          try {
            const msg = JSON.parse(e.data) as BusMessage;
            if (msg.from !== id) handler(msg);
          } catch {
            // Ignora mensajes no válidos
          }
        };
      } catch {
        socket = null;
      }
    },
  };
}
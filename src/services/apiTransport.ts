import { toast } from "sonner";
import type { Domain } from "@/features/core/types";
import type { BusMessage, Transport } from "@/shared/realtime";
import { getStoredToken, getWsBaseUrl, httpClient } from "./httpClient";

export function createApiTransport(): Transport {
  const id = crypto.randomUUID();
  let socket: WebSocket | null = null;
  let handler: ((message: BusMessage) => void) | null = null;
  let retryTimer: number | null = null;
  let retryDelay = 1000;
  let closed = false;

  const connect = () => {
    if (closed || typeof window === "undefined" || typeof WebSocket === "undefined") return;
    const token = getStoredToken();
    if (!token) return;

    const wsBase = getWsBaseUrl().replace(/^http/, "ws");
    try {
      socket = new WebSocket(`${wsBase}/ws?token=${encodeURIComponent(token)}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo abrir el canal en tiempo real.");
      scheduleReconnect();
      return;
    }

    socket.onopen = () => {
      retryDelay = 1000;
      void httpClient
        .get<Domain>("/bootstrap")
        .then((state) => handler?.({ kind: "snapshot", from: "server", state }))
        .catch((error: unknown) => {
          toast.error(
            error instanceof Error ? error.message : "No se pudo sincronizar el estado del servidor.",
          );
        });
    };

    socket.onmessage = (e: MessageEvent<string>) => {
      try {
        const message = JSON.parse(e.data) as BusMessage;
        if (message.from !== id) handler?.(message);
      } catch (error) {
        console.error("Mensaje WebSocket inválido:", error);
      }
    };

    socket.onclose = (event) => {
      socket = null;
      if (event.code === 4001) {
        window.dispatchEvent(new CustomEvent("brasaos:unauthorized"));
        return;
      }
      scheduleReconnect();
    };
  };

  const scheduleReconnect = () => {
    if (closed || retryTimer !== null) return;
    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      connect();
    }, retryDelay);
    retryDelay = Math.min(retryDelay * 2, 30000);
  };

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

    subscribe(nextHandler): void {
      handler = nextHandler;
      connect();
    },

    close(): void {
      closed = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      retryTimer = null;
      socket?.close(1000, "Session closed");
      socket = null;
    },
  };
}

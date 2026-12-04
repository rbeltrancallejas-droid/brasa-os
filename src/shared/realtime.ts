import type { Domain, DomainEvent } from "@/features/core/types";

export type BusMessage =
  | { kind: "hello"; from: string }
  | { kind: "snapshot"; from: string; state: Domain }
  | { kind: "event"; from: string; event: DomainEvent }
  | { kind: "sign-out-others"; from: string; staffId?: string }
  | { kind: "sign-out"; from: string };

/**
 * Transport seam for live updates. In the example-data stage it links the tabs of one browser;
 * a server channel replaces it without touching the store or the screens.
 */
export interface Transport {
  id: string;
  /** Resolves when the event is accepted; a rejection triggers a server-state refresh. */
  send(message: BusMessage): Promise<void>;
  subscribe(handler: (message: BusMessage) => void): void;
  close(): void;
}

export function createTabTransport(): Transport {
  const id = crypto.randomUUID();
  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("brasaos");
  return {
    id,
    send(message) {
      channel?.postMessage(message);
      return Promise.resolve();
    },
    subscribe(handler) {
      if (!channel) return;
      channel.onmessage = (e: MessageEvent<BusMessage>) => {
        if (e.data.from !== id) handler(e.data);
      };
    },
    close() {
      channel?.close();
    },
  };
}

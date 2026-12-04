import { produce } from "immer";
import { toast } from "sonner";
import { create } from "zustand";
import { useSession } from "@/features/auth/session";
import { createApiTransport } from "@/services/apiTransport";
import { httpClient, isMockMode } from "@/services/httpClient";
import { uid } from "@/shared/format";
import { createTabTransport, type Transport } from "@/shared/realtime";
import { applyEvent } from "./reducer";
import { createSeed } from "./seed";
import type { Domain, DomainEvent, EventBody } from "./types";

const EMPTY: Domain = {
  version: 0,
  staff: [],
  tables: [],
  menu: [],
  ingredients: [],
  orders: [],
  shifts: [],
  waste: [],
  purchaseOrders: [],
  notices: [],
  audit: [],
};

interface DomainStore extends Domain {
  booted: boolean;
}

export const useDomain = create<DomainStore>()(() => ({ ...EMPTY, booted: false }));

let transport: Transport | null = null;

function attachTransport(nextTransport: Transport): void {
  transport = nextTransport;
  nextTransport.subscribe((msg) => {
    if (msg.kind === "hello") {
      const { booted: _booted, ...state } = useDomain.getState();
      void nextTransport.send({ kind: "snapshot", from: nextTransport.id, state });
    } else if (msg.kind === "snapshot") {
      if (msg.state.version > useDomain.getState().version) useDomain.setState(msg.state);
    } else if (msg.kind === "event") {
      useDomain.setState((s) => produce(s, (d) => applyEvent(d, msg.event)));
    } else {
      useSession.getState().signOut();
    }
  });
}

/** Inicia el dominio en modo Mock (local) o conectado al Backend Express + PostgreSQL. */
export async function bootDomain(): Promise<void> {
  if (typeof window === "undefined" || useDomain.getState().booted) return;

  if (isMockMode()) {
    useDomain.setState({ ...createSeed(Date.now()), booted: true });
    const tabTransport = createTabTransport();
    attachTransport(tabTransport);
    void tabTransport.send({ kind: "hello", from: tabTransport.id });
    return;
  }

  useDomain.setState({ booted: true });
  try {
    const remoteState = await httpClient.get<Domain>("/bootstrap");
    useDomain.setState({ ...remoteState, booted: true });
    attachTransport(createApiTransport());
  } catch (err) {
    useDomain.setState({ booted: false });
    const msg = err instanceof Error ? err.message : "Error al conectar con el servidor.";
    toast.error(msg);
  }
}

/**
 * Única vía de escritura del sistema. Aplica el cambio optimista en pantalla
 * y revierte automáticamente si el backend (o el transporte) lo rechaza.
 */
export function dispatch(body: EventBody): string {
  const by = useSession.getState().staff?.id ?? "sistema";
  const event: DomainEvent = { ...body, id: uid(), at: Date.now(), by };
  const before = useDomain.getState();
  useDomain.setState((s) => produce(s, (d) => applyEvent(d, event)));
  transport?.send({ kind: "event", from: transport.id, event }).catch(() => {
    useDomain.setState(before);
    toast.error("No se pudo guardar el cambio. Se deshizo en pantalla.");
  });
  return event.id;
}

export function signOutOtherTerminals(): void {
  if (transport) void transport.send({ kind: "sign-out-others", from: transport.id });
}

export const staffName = (d: Pick<Domain, "staff">, id: string | null) =>
  d.staff.find((s) => s.id === id)?.name ?? "Sin asignar";
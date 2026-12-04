import { produce } from "immer";
import { toast } from "sonner";
import { create } from "zustand";
import { useSession } from "@/features/auth/session";
import { createApiTransport } from "@/services/apiTransport";
import { getStoredToken, httpClient, isMockMode } from "@/services/httpClient";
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
let bootTask: { token: string; promise: Promise<void> } | null = null;

function attachTransport(nextTransport: Transport): void {
  transport?.close();
  transport = nextTransport;
  nextTransport.subscribe((msg) => {
    if (msg.kind === "hello") {
      const { booted: _booted, ...state } = useDomain.getState();
      void nextTransport.send({ kind: "snapshot", from: nextTransport.id, state });
    } else if (msg.kind === "snapshot") {
      if (msg.state.version > useDomain.getState().version) useDomain.setState(msg.state);
    } else if (msg.kind === "event") {
      useDomain.setState((s) => produce(s, (d) => applyEvent(d, msg.event)));
    } else if (msg.kind === "sign-out") {
      useSession.getState().signOut();
    } else if (
      msg.kind === "sign-out-others" &&
      (!msg.staffId || msg.staffId === useSession.getState().staff?.id)
    ) {
      useSession.getState().signOut();
    }
  });
}

/** Inicia el dominio en modo Mock (local) o conectado al Backend Express + PostgreSQL. */
export async function bootDomain(): Promise<void> {
  if (typeof window === "undefined") return;

  if (isMockMode()) {
    if (useDomain.getState().booted) return;
    useDomain.setState({ ...createSeed(Date.now()), booted: true });
    const tabTransport = createTabTransport();
    attachTransport(tabTransport);
    void tabTransport.send({ kind: "hello", from: tabTransport.id });
    return;
  }

  // Sin sesión activa no se pide /bootstrap (evita 401 y toast al abrir el login)
  const token = getStoredToken();
  if (!token) return;
  if (bootTask?.token === token) return bootTask.promise;
  if (useDomain.getState().booted) return;

  const promise = (async () => {
    useDomain.setState({ booted: true });
    try {
      const remoteState = await httpClient.get<Domain>("/bootstrap");
      if (getStoredToken() !== token) return;
      useDomain.setState({ ...remoteState, booted: true });
      attachTransport(createApiTransport());
    } catch (err) {
      if (getStoredToken() === token) {
        useDomain.setState({ booted: false });
        const msg = err instanceof Error ? err.message : "Error al conectar con el servidor.";
        toast.error(msg);
      }
    } finally {
      if (bootTask?.token === token) bootTask = null;
    }
  })();
  bootTask = { token, promise };
  return promise;
}

// Reacciona automáticamente a inicio y cierre de sesión
if (typeof window !== "undefined") {
  useSession.subscribe((state, prev) => {
    if (!isMockMode() && state.token && state.token !== prev.token) {
      useDomain.setState({ booted: false });
      void bootDomain();
    } else if (!isMockMode() && !state.token && prev.token) {
      transport?.close();
      transport = null;
      useDomain.setState({ ...EMPTY, booted: false });
    }
  });
}

export function dispatch(body: EventBody): string {
  const by = useSession.getState().staff?.id ?? "sistema";
  const event: DomainEvent = { ...body, id: uid(), at: Date.now(), by };
  useDomain.setState((s) => produce(s, (d) => applyEvent(d, event)));
  const activeTransport = transport;
  if (activeTransport) {
    void activeTransport.send({ kind: "event", from: activeTransport.id, event }).catch(
      async (error: unknown) => {
        if (transport !== activeTransport) return;
        try {
          const remoteState = await httpClient.get<Domain>("/bootstrap");
          if (transport === activeTransport) {
            useDomain.setState({ ...remoteState, booted: true });
          }
        } catch (syncError) {
          const message =
            syncError instanceof Error ? syncError.message : "No se pudo sincronizar el estado.";
          toast.error(`No se guardó ni se pudo actualizar el estado: ${message}`);
          return;
        }
        const message = error instanceof Error ? error.message : "Error al guardar el cambio.";
        toast.error(`${message} Se recuperó el estado guardado en el servidor.`);
      },
    );
  }
  return event.id;
}

export function signOutOtherTerminals(): void {
  if (transport) {
    const staffId = useSession.getState().staff?.id;
    void transport.send({
      kind: "sign-out-others",
      from: transport.id,
      ...(staffId ? { staffId } : {}),
    });
  }
}

export const staffName = (d: Pick<Domain, "staff">, id: string | null) =>
  d.staff.find((s) => s.id === id)?.name ?? "Sin asignar";
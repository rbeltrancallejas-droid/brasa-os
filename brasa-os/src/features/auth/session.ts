import { redirect } from "@tanstack/react-router";
import { create } from "zustand";
import { toast } from "sonner";
import type { Staff } from "@/features/core/types";
import { authService } from "@/services/authService";
import { isMockMode } from "@/services/httpClient";
import { canAccess, homeFor, type GuardedPath } from "./roles";

const STORAGE_KEY = "brasaos_session";

function loadStoredSession(): { staff: Staff | null; token: string | null } {
  if (typeof window === "undefined") return { staff: null, token: null };
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { staff: null, token: null };
    const parsed = JSON.parse(raw) as { staff?: Staff; token?: string; sessionId?: string };
    const token = parsed.sessionId ?? parsed.token ?? null;

    // En modo real, descarta cualquier token mock residual
    if (!isMockMode() && (!token || token.startsWith("mock-jwt-"))) {
      sessionStorage.removeItem(STORAGE_KEY);
      return { staff: null, token: null };
    }

    return {
      staff: parsed.staff ?? null,
      token,
    };
  } catch {
    return { staff: null, token: null };
  }
}

interface SessionState {
  staff: Staff | null;
  token: string | null;
  locked: boolean;
  signIn: (staff: Staff, token?: string) => void;
  signOut: () => void;
  lock: () => void;
  unlock: () => void;
}

const initial = loadStoredSession();

export const useSession = create<SessionState>()((set, get) => ({
  staff: initial.staff,
  token: initial.token,
  locked: false,
  signIn: (staff, token) => {
    const finalToken = token ?? (isMockMode() ? `mock-jwt-${staff.id}` : "");
    if (!finalToken) {
      throw new Error("No se recibió un ID de sesión válido del servidor.");
    }
    if (typeof window !== "undefined") {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ staff, token: finalToken, sessionId: finalToken }),
      );
    }
    set({ staff, token: finalToken, locked: false });
  },
  signOut: () => {
    const hadToken = Boolean(get().token);
    if (hadToken) {
      void authService.logout().catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message : "No se pudo cerrar la sesión en el servidor.");
      });
    }
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(STORAGE_KEY);
    }
    set({ staff: null, token: null, locked: false });
  },
  lock: () => set({ locked: true }),
  unlock: () => set({ locked: false }),
}));

if (typeof window !== "undefined") {
  window.addEventListener("brasaos:unauthorized", () => {
    if (useSession.getState().token) {
      useSession.getState().signOut();
    }
  });
}

/** Route guard for beforeLoad: no session goes to the access screen, wrong role to that role's home. */
export function guard(path: GuardedPath): void {
  const staff = useSession.getState().staff;
  if (!staff) throw redirect({ to: "/" });
  if (!canAccess(staff.role, path)) throw redirect({ to: homeFor(staff.role) });
}

/** Hook for screens under the guard, where a session always exists. */
export function useStaff(): Staff {
  const staff = useSession((s) => s.staff);
  if (!staff) throw new Error("Sesión no iniciada");
  return staff;
}
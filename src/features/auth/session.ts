import { redirect } from "@tanstack/react-router";
import { create } from "zustand";
import type { Staff } from "@/features/core/types";
import { authService } from "@/services/authService";
import { canAccess, homeFor, type GuardedPath } from "./roles";

const STORAGE_KEY = "brasaos_session";

function loadStoredSession(): { staff: Staff | null; token: string | null } {
  if (typeof window === "undefined") return { staff: null, token: null };
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { staff: null, token: null };
    const parsed = JSON.parse(raw) as { staff?: Staff; token?: string };
    return {
      staff: parsed.staff ?? null,
      token: parsed.token ?? null,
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

export const useSession = create<SessionState>()((set) => ({
  staff: initial.staff,
  token: initial.token,
  locked: false,
  signIn: (staff, token = `mock-jwt-${staff.id}`) => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ staff, token }));
    }
    set({ staff, token, locked: false });
  },
  signOut: () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(STORAGE_KEY);
    }
    void authService.logout();
    set({ staff: null, token: null, locked: false });
  },
  lock: () => set({ locked: true }),
  unlock: () => set({ locked: false }),
}));

if (typeof window !== "undefined") {
  window.addEventListener("brasaos:unauthorized", () => {
    useSession.getState().signOut();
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
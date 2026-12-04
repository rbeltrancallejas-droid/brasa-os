import { httpClient, isMockMode } from "./httpClient";
import type { Role } from "@/features/auth/roles";

const SESSION_KEY = "brasaos_session";

export interface SessionStaff {
  id: string;
  name: string;
  role: Role;
  email?: string | null;
}

export interface StoredSession {
  sessionId: string;
  token: string;
  staff: SessionStaff;
  user: SessionStaff;
}

type RawLoginPayload = {
  sessionId?: unknown;
  token?: unknown;
  staff?: unknown;
  user?: unknown;
  data?: {
    sessionId?: unknown;
    token?: unknown;
    staff?: unknown;
    user?: unknown;
  };
};

const ROLES = new Set<Role>([
  "ADMIN",
  "CAJERO",
  "MESERO",
  "COCINA",
  "BARMAN",
  "HOSTESS",
  "INVENTARIO",
]);

function normalizeSession(raw: RawLoginPayload): StoredSession {
  const source = raw.data ?? raw;
  const rawId =
    typeof source.sessionId === "string" && source.sessionId.trim()
      ? source.sessionId.trim()
      : typeof source.token === "string" && source.token.trim()
        ? source.token.trim()
        : "";

  if (!rawId || rawId.startsWith("mock-jwt-")) {
    throw new Error("El servidor no devolvió un ID de sesión válido.");
  }

  const rawPerson = (source.staff ?? source.user ?? {}) as Record<string, unknown>;
  const role = rawPerson["role"];
  if (
    typeof rawPerson["id"] !== "string" ||
    typeof rawPerson["name"] !== "string" ||
    typeof role !== "string" ||
    !ROLES.has(role as Role)
  ) {
    throw new Error("El servidor devolvió datos de usuario inválidos.");
  }

  const member: SessionStaff = {
    id: rawPerson["id"],
    name: rawPerson["name"],
    role: role as Role,
    email: typeof rawPerson["email"] === "string" ? rawPerson["email"] : null,
  };

  return {
    sessionId: rawId,
    token: rawId,
    staff: member,
    user: member,
  };
}

export function setSessionStorage(session: StoredSession): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSessionStorage(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export function getSessionStorage(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    const sid = parsed.sessionId || parsed.token;
    if (!sid || typeof sid !== "string" || sid.startsWith("mock-jwt-")) {
      return null;
    }
    const member = parsed.staff ?? parsed.user;
    if (!member) return null;
    return {
      sessionId: sid,
      token: sid,
      staff: member,
      user: member,
    };
  } catch {
    return null;
  }
}

export const authService = {
  async pinLogin(pin: string): Promise<StoredSession> {
    if (isMockMode()) {
      throw new Error("El modo mock está activo (VITE_USE_MOCKS=true).");
    }
    const res = await httpClient.post<RawLoginPayload>("/auth/pin-login", { pin });
    const session = normalizeSession(res);
    setSessionStorage(session);
    return session;
  },

  async emailLogin(email: string, password: string): Promise<StoredSession> {
    if (isMockMode()) {
      throw new Error("El modo mock está activo (VITE_USE_MOCKS=true).");
    }
    const res = await httpClient.post<RawLoginPayload>("/auth/login", { email, password });
    const session = normalizeSession(res);
    setSessionStorage(session);
    return session;
  },

  async verifyAdminPin(pin: string): Promise<{ adminName: string; authorizationToken: string }> {
    if (isMockMode()) {
      throw new Error("La verificación remota no está disponible en modo mock.");
    }
    const response = await httpClient.post<{
      authorized: boolean;
      adminName: string;
      authorizationToken: string;
    }>("/auth/verify-admin-pin", { pin });
    if (!response.authorized || !response.adminName || !response.authorizationToken) {
      throw new Error("PIN de administrador inválido.");
    }
    return { adminName: response.adminName, authorizationToken: response.authorizationToken };
  },

  async logout(sessionId = getSessionStorage()?.sessionId): Promise<void> {
    try {
      if (!isMockMode() && sessionId) {
        await httpClient.post("/auth/logout");
      }
    } finally {
      if (getSessionStorage()?.sessionId === sessionId) clearSessionStorage();
    }
  },
};
const SESSION_KEY = "brasaos_session";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isMockMode(): boolean {
  const flag = import.meta.env.VITE_USE_MOCKS;
  if (flag === undefined || flag === "") return true;
  return flag.toLowerCase() === "true";
}

export function getApiBaseUrl(): string {
  return (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");
}

export function getWsBaseUrl(): string {
  const configured = import.meta.env.VITE_WS_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "http://localhost:4000";
}

export function getStoredToken(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: unknown };
    return typeof parsed.token === "string" ? parsed.token : null;
  } catch {
    return null;
  }
}

async function request<T>(method: string, endpoint: string, body?: unknown): Promise<T> {
  const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `${getApiBaseUrl()}${path}`;
  const token = getStoredToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const init: RequestInit = { method, headers };
  if (body !== undefined) {
    init.body = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiError(0, `No se pudo conectar con el servidor API (${getApiBaseUrl()}).`);
  }

  if (!res.ok) {
    let message = `Error HTTP ${res.status}`;
    try {
      const payload: unknown = await res.json();
      if (
        typeof payload === "object" &&
        payload !== null &&
        "message" in payload &&
        typeof payload.message === "string"
      ) {
        message = payload.message;
      }
    } catch {
      // Mantiene el mensaje genérico si la respuesta no es JSON
    }

    const isAuthEndpoint =
      path.startsWith("/auth/login") ||
      path.startsWith("/auth/pin-login") ||
      path.startsWith("/auth/logout");

    if (res.status === 401 && !isAuthEndpoint && token) {
      window.dispatchEvent(new CustomEvent("brasaos:unauthorized"));
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export const httpClient = {
  get: <T>(endpoint: string) => request<T>("GET", endpoint),
  post: <T>(endpoint: string, body?: unknown) => request<T>("POST", endpoint, body),
  put: <T>(endpoint: string, body?: unknown) => request<T>("PUT", endpoint, body),
  patch: <T>(endpoint: string, body?: unknown) => request<T>("PATCH", endpoint, body),
  delete: <T>(endpoint: string, body?: unknown) => request<T>("DELETE", endpoint, body),
};
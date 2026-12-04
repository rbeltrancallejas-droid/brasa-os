import { STAFF } from "@/features/core/seed";
import type { Staff } from "@/features/core/types";
import { httpClient, isMockMode } from "./httpClient";

export interface AuthResult {
  staff: Staff;
  token: string;
}

export const authService = {
  async loginWithPin(pin: string): Promise<AuthResult | null> {
    if (isMockMode()) {
      const who = STAFF.find((s) => s.pin === pin);
      if (!who) return null;
      return { staff: who, token: `mock-jwt-${who.id}` };
    }

    try {
      return await httpClient.post<AuthResult>("/auth/pin-login", { pin });
    } catch {
      return null;
    }
  },

  async loginWithEmail(email: string, password: string): Promise<AuthResult | null> {
    if (isMockMode()) {
      const normalized = email.trim().toLowerCase();
      const who = STAFF.find((s) => s.email !== null && s.email === normalized && s.password === password);
      if (!who) return null;
      return { staff: who, token: `mock-jwt-${who.id}` };
    }

    try {
      return await httpClient.post<AuthResult>("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });
    } catch {
      return null;
    }
  },

  async verifyAdminPin(pin: string, localStaff: Staff[]): Promise<string | null> {
    if (isMockMode()) {
      const admin = localStaff.find((s) => s.role === "ADMIN" && s.pin === pin);
      return admin ? admin.name : null;
    }

    try {
      const res = await httpClient.post<{ authorized: boolean; adminName: string }>(
        "/auth/verify-admin-pin",
        { pin },
      );
      return res.authorized ? res.adminName : null;
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    if (!isMockMode()) {
      try {
        await httpClient.post("/auth/logout");
      } catch {
        // Siempre limpia sesión local aunque el servidor no responda
      }
    }
  },
};
export type Role = "ADMIN" | "CAJERO" | "MESERO" | "COCINA" | "BARMAN" | "HOSTESS" | "INVENTARIO";

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Administrador",
  CAJERO: "Cajero",
  MESERO: "Mesero",
  COCINA: "Cocina",
  BARMAN: "Barman",
  HOSTESS: "Hostess",
  INVENTARIO: "Inventario",
};

/** Single source of truth for which role may open which module. */
export const MODULES = [
  { path: "/comedor", label: "Comedor", roles: ["ADMIN", "MESERO", "HOSTESS"] },
  { path: "/cocina", label: "Cocina", roles: ["ADMIN", "COCINA"] },
  { path: "/barra", label: "Barra", roles: ["ADMIN", "BARMAN"] },
  { path: "/caja", label: "Caja", roles: ["ADMIN", "CAJERO"] },
  { path: "/inventario", label: "Inventario", roles: ["ADMIN", "INVENTARIO"] },
  { path: "/admin", label: "Panel", roles: ["ADMIN"] },
] as const satisfies readonly { path: string; label: string; roles: readonly Role[] }[];

export type ModulePath = (typeof MODULES)[number]["path"];

/** Screens reached from inside a module rather than from the navigation. */
const SUB_SCREENS: Record<string, readonly Role[]> = {
  "/comanda": ["ADMIN", "MESERO", "BARMAN"],
  "/corte": ["ADMIN", "CAJERO"],
};

export type GuardedPath = ModulePath | "/comanda" | "/corte";

export function canAccess(role: Role, path: GuardedPath): boolean {
  const mod = MODULES.find((m) => m.path === path);
  const roles: readonly Role[] | undefined = mod ? mod.roles : SUB_SCREENS[path];
  return roles ? roles.includes(role) : false;
}

export function modulesFor(role: Role) {
  return MODULES.filter((m) => (m.roles as readonly Role[]).includes(role));
}

export function homeFor(role: Role): ModulePath {
  const home: Record<Role, ModulePath> = {
    ADMIN: "/admin",
    CAJERO: "/caja",
    MESERO: "/comedor",
    COCINA: "/cocina",
    BARMAN: "/barra",
    HOSTESS: "/comedor",
    INVENTARIO: "/inventario",
  };
  return home[role];
}

/** Kitchen and bar screens run dark: low light, long exposure. */
export function usesDarkStation(role: Role): boolean {
  return role === "COCINA" || role === "BARMAN";
}

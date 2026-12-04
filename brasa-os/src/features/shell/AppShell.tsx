import { Link } from "@tanstack/react-router";
import {
  Bell, Boxes, ChefHat, LayoutDashboard, LogOut, Martini, UtensilsCrossed, Wallet, type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { LogoutDialog } from "@/features/auth/LogoutDialog";
import { PinPad } from "@/features/auth/PinPad";
import { modulesFor, ROLE_LABEL, usesDarkStation, type ModulePath } from "@/features/auth/roles";
import { useSession, useStaff } from "@/features/auth/session";
import { dispatch, useDomain } from "@/features/core/store";
import { clock } from "@/shared/format";
import { Logo } from "@/shared/Logo";
import { useNow } from "@/shared/use-now";

const ICONS: Record<ModulePath, LucideIcon> = {
  "/comedor": UtensilsCrossed,
  "/cocina": ChefHat,
  "/barra": Martini,
  "/caja": Wallet,
  "/inventario": Boxes,
  "/admin": LayoutDashboard,
};

export function AppShell({ children }: { children: ReactNode }) {
  const staff = useStaff();
  const locked = useSession((s) => s.locked);
  const unlock = useSession((s) => s.unlock);
  const [leaving, setLeaving] = useState(false);
  const modules = modulesFor(staff.role);
  const now = useNow(15_000);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", usesDarkStation(staff.role));
    return () => root.classList.remove("dark");
  }, [staff.role]);

  if (locked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-5">
        <Logo />
        <div className="text-center">
          <h1 className="text-2xl font-bold">Terminal bloqueada</h1>
          <p className="mt-1 text-muted-foreground">
            {staff.name}, tu turno de caja sigue abierto. Escribe tu PIN para continuar.
          </p>
        </div>
        <PinPad
          onTry={(pin) => {
            if (pin !== staff.pin) return false;
            unlock();
            return true;
          }}
        />
      </div>
    );
  }

  const link = "touch flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";
  const active = "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground";

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r bg-card p-3 md:flex">
        <Logo className="px-2 py-3" />
        <nav className="mt-4 flex flex-1 flex-col gap-1" aria-label="Módulos">
          {modules.map((m) => {
            const Icon = ICONS[m.path];
            return (
              <Link key={m.path} to={m.path} className={link} activeProps={{ className: active }}>
                <Icon className="size-5 shrink-0" /> {m.label}
              </Link>
            );
          })}
        </nav>
        <button type="button" className={link} onClick={() => setLeaving(true)}>
          <LogOut className="size-5 shrink-0" /> Salir
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b bg-card/95 px-4 py-2 backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <Logo compact className="md:hidden" />
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold">{staff.name}</p>
              <p className="truncate text-xs text-muted-foreground">{ROLE_LABEL[staff.role]}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="num hidden text-sm text-muted-foreground sm:inline">{clock(now)}</span>
            <Notices staffId={staff.id} />
            <button
              type="button"
              onClick={() => setLeaving(true)}
              className="touch inline-flex items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium hover:bg-accent md:hidden"
              aria-label="Salir"
            >
              <LogOut className="size-5" />
            </button>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 pb-24 md:p-6 md:pb-6">{children}</main>

        {modules.length > 1 && (
          <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card md:hidden" aria-label="Módulos">
            {modules.map((m) => {
              const Icon = ICONS[m.path];
              return (
                <Link
                  key={m.path}
                  to={m.path}
                  className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
                  activeProps={{ className: "text-primary" }}
                >
                  <Icon className="size-5" /> {m.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      <LogoutDialog open={leaving} onOpenChange={setLeaving} />
    </div>
  );
}

function Notices({ staffId }: { staffId: string }) {
  const notices = useDomain((d) => d.notices);
  const mine = notices.filter((n) => n.to === staffId);
  const unread = mine.filter((n) => !n.read);
  const seen = useRef<string | null>(null);
  const latest = unread[0];

  useEffect(() => {
    if (latest && seen.current !== latest.id) {
      if (seen.current !== null || Date.now() - latest.at < 5000) toast(latest.text, { icon: "🔔" });
      seen.current = latest.id;
    }
  }, [latest]);

  return (
    <Popover onOpenChange={(open) => !open && unread.length > 0 && dispatch({ type: "notice/readAll", staffId })}>
      <PopoverTrigger asChild>
        <button type="button" className="touch relative inline-flex items-center justify-center rounded-lg border hover:bg-accent" aria-label={`Avisos: ${unread.length} sin leer`}>
          <Bell className="size-5" />
          {unread.length > 0 && (
            <span className="num absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-crimson text-[11px] font-bold text-crimson-foreground">
              {unread.length}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <p className="border-b px-4 py-3 font-display font-bold">Avisos</p>
        <ul className="max-h-80 overflow-auto">
          {mine.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">Sin avisos por ahora.</li>}
          {mine.slice(0, 12).map((n) => (
            <li key={n.id} className="flex items-start justify-between gap-3 border-b px-4 py-3 text-sm last:border-0">
              <span className={n.read ? "text-muted-foreground" : "font-medium"}>{n.text}</span>
              <span className="num shrink-0 text-xs text-muted-foreground">{clock(n.at)}</span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

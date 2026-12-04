import { Link, useNavigate } from "@tanstack/react-router";
import { BellRing, Clock, Minus, Plus, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { canAccess } from "@/features/auth/roles";
import { useStaff } from "@/features/auth/session";
import { dispatch, staffName, useDomain } from "@/features/core/store";
import type { DiningTable, Zone } from "@/features/core/types";
import { cn } from "@/lib/utils";
import { elapsed } from "@/shared/format";
import { useNow } from "@/shared/use-now";
import { TABLE_STATUS } from "./status";

const ZONES: (Zone | "Todas")[] = ["Todas", "Salón", "Terraza", "Barra", "VIP"];

export function FloorScreen() {
  const me = useStaff();
  const tables = useDomain((d) => d.tables);
  const orders = useDomain((d) => d.orders);
  const staff = useDomain((d) => d.staff);
  const now = useNow();
  const [zone, setZone] = useState<Zone | "Todas">("Todas");
  const [onlyMine, setOnlyMine] = useState(me.role === "MESERO");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visible = tables.filter(
    (t) => (zone === "Todas" || t.zone === zone) && (!onlyMine || t.waiterId === me.id || t.status === "LIBRE"),
  );
  const selected = tables.find((t) => t.id === selectedId) ?? null;
  const chip = "touch rounded-full border px-4 text-sm font-medium transition-colors";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Comedor</h1>
          <p className="text-sm text-muted-foreground">
            <span className="num">{tables.filter((t) => t.orderId).length}</span> mesas ocupadas de{" "}
            <span className="num">{tables.length}</span>
          </p>
        </div>
        {me.role === "MESERO" && (
          <button type="button" aria-pressed={onlyMine} onClick={() => setOnlyMine((v) => !v)} className={cn(chip, onlyMine ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>
            Mis mesas y libres
          </button>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Zonas">
        {ZONES.map((z) => (
          <button key={z} type="button" role="tab" aria-selected={zone === z} onClick={() => setZone(z)} className={cn(chip, "shrink-0", zone === z ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-accent")}>
            {z}
          </button>
        ))}
      </div>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {Object.values(TABLE_STATUS).map((s) => (
          <li key={s.label} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-full", s.dot)} /> {s.label}
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {visible.map((t) => {
          const s = TABLE_STATUS[t.status];
          const order = orders.find((o) => o.id === t.orderId);
          const ready = order?.items.some((i) => i.status === "LISTO") ?? false;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(t.id)}
              className={cn("relative flex min-h-32 flex-col rounded-xl border-2 p-3 text-left transition-shadow hover:shadow-lift focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring", s.card)}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="font-display text-lg font-bold">{t.name}</span>
                <span className="num flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="size-3.5" />
                  {t.guests > 0 ? `${t.guests}/${t.seats}` : t.seats}
                </span>
              </span>
              <span className="mt-1 flex items-center gap-1.5 text-sm font-medium">
                <span className={cn("size-2.5 rounded-full", s.dot)} />
                {t.mergedInto ? `Unida a ${tables.find((x) => x.id === t.mergedInto)?.name ?? ""}` : s.label}
              </span>
              <span className="mt-auto flex items-end justify-between gap-2 pt-2 text-xs text-muted-foreground">
                <span className="truncate">
                  {t.reservation ? `${t.reservation.name} · ${t.reservation.time}` : t.waiterId ? staffName({ staff }, t.waiterId) : t.zone}
                </span>
                {t.seatedAt !== null && (
                  <span className="num flex shrink-0 items-center gap-1 text-foreground">
                    <Clock className="size-3.5" /> {elapsed(now - t.seatedAt)}
                  </span>
                )}
              </span>
              {ready && (
                <span className="absolute -top-2 -right-2 flex size-7 items-center justify-center rounded-full bg-crimson text-crimson-foreground" title="Hay platillos listos">
                  <BellRing className="size-4" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <Sheet open={selected !== null} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent className="w-full overflow-auto sm:max-w-md">
          {selected && <TablePanel table={selected} close={() => setSelectedId(null)} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function TablePanel({ table, close }: { table: DiningTable; close: () => void }) {
  const me = useStaff();
  const navigate = useNavigate();
  const tables = useDomain((d) => d.tables);
  const staff = useDomain((d) => d.staff);
  const order = useDomain((d) => d.orders.find((o) => o.id === table.orderId));
  const waiters = staff.filter((s) => s.role === "MESERO");
  const [guests, setGuests] = useState(Math.min(2, table.seats));
  const [waiterId, setWaiterId] = useState(me.role === "MESERO" ? me.id : (waiters[0]?.id ?? ""));
  const [resName, setResName] = useState("");
  const [resTime, setResTime] = useState("20:00");
  const canOrder = canAccess(me.role, "/comanda");
  const canHost = me.role === "HOSTESS" || me.role === "ADMIN";
  const free = table.status === "LIBRE" || table.status === "RESERVADA";
  const mergeable = tables.filter((t) => t.status === "LIBRE" && t.zone === table.zone && t.id !== table.id);
  const merged = tables.filter((t) => t.mergedInto === table.id);
  const hasReady = order?.items.some((i) => i.status === "LISTO") ?? false;
  const step = "touch inline-flex items-center justify-center rounded-lg border bg-card hover:bg-accent";

  return (
    <div className="space-y-5">
      <SheetHeader className="text-left">
        <SheetTitle className="text-2xl">{table.name}</SheetTitle>
        <SheetDescription>
          {table.zone} · {table.seats} lugares · {TABLE_STATUS[table.status].label}
          {table.reservation && ` · ${table.reservation.name}, ${table.reservation.time}`}
        </SheetDescription>
      </SheetHeader>

      {table.mergedInto && (
        <Button variant="outline" className="h-12 w-full" onClick={() => { dispatch({ type: "table/unmerge", tableId: table.id }); close(); }}>
          Separar de {tables.find((t) => t.id === table.mergedInto)?.name}
        </Button>
      )}

      {free && !table.mergedInto && (
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <h3 className="font-bold">Sentar comensales</h3>
          <div className="flex items-center justify-between">
            <Label>Comensales</Label>
            <div className="flex items-center gap-3">
              <button type="button" className={step} onClick={() => setGuests((g) => Math.max(1, g - 1))} aria-label="Quitar comensal"><Minus className="size-5" /></button>
              <span className="num w-8 text-center text-xl font-bold">{guests}</span>
              <button type="button" className={step} onClick={() => setGuests((g) => Math.min(table.seats + 4, g + 1))} aria-label="Agregar comensal"><Plus className="size-5" /></button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="waiter">Mesero responsable</Label>
            <Select value={waiterId} onValueChange={setWaiterId}>
              <SelectTrigger id="waiter" className="h-12"><SelectValue /></SelectTrigger>
              <SelectContent>
                {waiters.map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button
            className="h-12 w-full text-base font-semibold"
            disabled={!waiterId}
            onClick={() => {
              const orderId = dispatch({ type: "table/seat", tableId: table.id, guests, waiterId });
              if (canOrder) void navigate({ to: "/comanda/$orderId", params: { orderId } });
              else close();
            }}
          >
            {canOrder ? "Sentar y tomar comanda" : "Sentar mesa"}
          </Button>
        </section>
      )}

      {table.status === "LIBRE" && canHost && (
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <h3 className="font-bold">Reservar</h3>
          <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
            <div className="space-y-2">
              <Label htmlFor="res-name">A nombre de</Label>
              <Input id="res-name" className="h-12" value={resName} onChange={(e) => setResName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="res-time">Hora</Label>
              <Input id="res-time" type="time" className="num h-12" value={resTime} onChange={(e) => setResTime(e.target.value)} />
            </div>
          </div>
          <Button variant="outline" className="h-12 w-full" disabled={!resName.trim()} onClick={() => { dispatch({ type: "table/reserve", tableId: table.id, name: resName.trim(), time: resTime }); close(); }}>
            Guardar reserva
          </Button>
        </section>
      )}
      {table.status === "RESERVADA" && canHost && (
        <Button variant="outline" className="h-12 w-full" onClick={() => { dispatch({ type: "table/status", tableId: table.id, status: "LIBRE" }); close(); }}>
          Liberar reserva
        </Button>
      )}

      {order && (
        <section className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg border bg-card p-3"><p className="text-xs text-muted-foreground">Comensales</p><p className="num text-lg font-bold">{table.guests}</p></div>
            <div className="rounded-lg border bg-card p-3"><p className="text-xs text-muted-foreground">Platillos</p><p className="num text-lg font-bold">{order.items.length}</p></div>
          </div>
          {canOrder && (
            <Button asChild className="h-12 w-full text-base font-semibold">
              <Link to="/comanda/$orderId" params={{ orderId: order.id }}>Abrir comanda</Link>
            </Button>
          )}
          {hasReady && (
            <Button variant="secondary" className="h-12 w-full border" onClick={() => dispatch({ type: "order/deliver", orderId: order.id })}>
              <BellRing /> Marcar listos como entregados
            </Button>
          )}
          <div className="space-y-2">
            <Label htmlFor="change-waiter">Mesero responsable</Label>
            <Select value={table.waiterId ?? ""} onValueChange={(v) => dispatch({ type: "table/waiter", tableId: table.id, waiterId: v })}>
              <SelectTrigger id="change-waiter" className="h-12"><SelectValue /></SelectTrigger>
              <SelectContent>
                {waiters.map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="merge">Unir con otra mesa libre</Label>
            <Select value="" onValueChange={(v) => dispatch({ type: "table/merge", tableId: v, intoId: table.id })}>
              <SelectTrigger id="merge" className="h-12"><SelectValue placeholder={mergeable.length ? "Elige una mesa" : "No hay mesas libres en la zona"} /></SelectTrigger>
              <SelectContent>
                {mergeable.map((t) => <SelectItem key={t.id} value={t.id}>{t.name} · {t.seats} lugares</SelectItem>)}
              </SelectContent>
            </Select>
            {merged.map((t) => (
              <Button key={t.id} variant="outline" className="h-12 w-full" onClick={() => dispatch({ type: "table/unmerge", tableId: t.id })}>
                Separar {t.name}
              </Button>
            ))}
          </div>
        </section>
      )}

      {table.status === "POR_LIMPIAR" && (
        <Button className="h-12 w-full text-base font-semibold" onClick={() => { dispatch({ type: "table/status", tableId: table.id, status: "LIBRE" }); close(); }}>
          Mesa limpia y lista
        </Button>
      )}
    </div>
  );
}

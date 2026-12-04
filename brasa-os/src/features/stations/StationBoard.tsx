import { AlertTriangle, BookOpen, Check, CheckCheck, Layers, LayoutGrid } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inPrep, slaLevel, type Sla } from "@/features/core/logic";
import { dispatch, staffName, useDomain } from "@/features/core/store";
import type { MenuItem, Station } from "@/features/core/types";
import { cn } from "@/lib/utils";
import { elapsed } from "@/shared/format";
import { useNow } from "@/shared/use-now";

const SLA: Record<Sla, { label: string; head: string; ring: string }> = {
  EN_TIEMPO: { label: "En tiempo", head: "bg-success text-success-foreground", ring: "border-success" },
  ATENCION: { label: "Atención", head: "bg-warning text-warning-foreground", ring: "border-warning" },
  RETRASADO: { label: "Retrasado", head: "bg-crimson text-crimson-foreground", ring: "border-crimson" },
};

/** Shared live board for kitchen (KDS) and bar (BDS): oldest ticket first, SLA colour by elapsed time. */
export function StationBoard({ station, title, actions }: { station: Station; title: string; actions?: ReactNode }) {
  const orders = useDomain((d) => d.orders);
  const staff = useDomain((d) => d.staff);
  const menu = useDomain((d) => d.menu);
  const now = useNow();
  const [grouped, setGrouped] = useState(false);
  const [recipe, setRecipe] = useState<MenuItem | null>(null);

  const tickets = orders
    .filter((o) => o.status === "ABIERTA")
    .map((o) => ({ order: o, items: inPrep(o, station) }))
    .filter((t) => t.items.length > 0)
    .map((t) => ({ ...t, since: Math.min(...t.items.map((i) => i.firedAt ?? now)) }))
    .sort((a, b) => a.since - b.since);

  const production = new Map<string, number>();
  for (const t of tickets)
    for (const i of t.items)
      if (i.status === "EN_PREPARACION") production.set(i.name, (production.get(i.name) ?? 0) + i.qty);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="text-muted-foreground">
            <span className="num text-foreground">{tickets.length}</span> {tickets.length === 1 ? "comanda" : "comandas"} en preparación
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {actions}
          <Button variant="outline" className="h-12" aria-pressed={grouped} onClick={() => setGrouped((g) => !g)}>
            {grouped ? <LayoutGrid /> : <Layers />} {grouped ? "Ver comandas" : "Vista de producción"}
          </Button>
        </div>
      </div>

      {tickets.length === 0 && (
        <div className="rounded-2xl border border-dashed py-24 text-center">
          <CheckCheck className="mx-auto size-12 text-success" />
          <p className="mt-3 font-display text-2xl font-bold">Estación al día</p>
          <p className="text-muted-foreground">Las nuevas comandas aparecen aquí al instante.</p>
        </div>
      )}

      {grouped ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[...production.entries()].sort((a, b) => b[1] - a[1]).map(([name, qty]) => (
            <li key={name} className="flex items-center justify-between gap-4 rounded-2xl border bg-card p-5">
              <span className="font-display text-2xl font-bold">{name}</span>
              <span className="num text-5xl font-bold text-primary">{qty}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {tickets.map(({ order, items, since }) => {
            const sla = SLA[slaLevel(now - since, station)];
            return (
              <article key={order.id} className={cn("overflow-hidden rounded-2xl border-2 bg-card", sla.ring)} aria-label={`Comanda ${order.label}`}>
                <header className={cn("flex items-center justify-between gap-3 px-4 py-3", sla.head)}>
                  <div className="min-w-0">
                    <p className="truncate font-display text-2xl font-extrabold">{order.label}</p>
                    <p className="truncate text-sm font-medium">{staffName({ staff }, order.waiterId)} · {sla.label}</p>
                  </div>
                  <span className="num shrink-0 text-3xl font-bold">{elapsed(now - since)}</span>
                </header>
                <ul className="divide-y">
                  {items.map((i) => {
                    const done = i.status === "HECHO";
                    const spec = menu.find((m) => m.id === i.menuItemId);
                    return (
                      <li key={i.id} className="flex items-stretch">
                        <button type="button" aria-pressed={done} onClick={() => dispatch({ type: "item/done", orderId: order.id, itemId: i.id })} className="flex min-h-16 flex-1 items-start gap-3 px-4 py-3 text-left hover:bg-accent">
                          <span className={cn("mt-1 flex size-7 shrink-0 items-center justify-center rounded-md border-2", done ? "border-success bg-success text-success-foreground" : "border-input")}>
                            {done && <Check className="size-5" />}
                          </span>
                          <span className="min-w-0">
                            <span className={cn("block text-xl leading-tight font-semibold", done && "text-muted-foreground line-through")}>
                              <span className="num">{i.qty}×</span> {i.name}
                            </span>
                            {i.mods.length > 0 && <span className="block text-base text-muted-foreground">{i.mods.join(" · ")}</span>}
                            {i.allergy && (
                              <span className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-crimson px-2 py-1 text-sm font-bold text-crimson-foreground">
                                <AlertTriangle className="size-4" /> {i.allergy}
                              </span>
                            )}
                          </span>
                        </button>
                        {spec?.spec && (
                          <button type="button" className="touch flex items-center justify-center border-l px-3 text-muted-foreground hover:bg-accent hover:text-foreground" onClick={() => setRecipe(spec)} aria-label={`Receta de ${i.name}`}>
                            <BookOpen className="size-5" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="p-3">
                  <Button className="h-14 w-full text-lg font-bold" onClick={() => dispatch({ type: "station/bump", orderId: order.id, station })}>
                    <CheckCheck className="size-5!" /> Listo para entregar
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog open={recipe !== null} onOpenChange={(o) => !o && setRecipe(null)}>
        <DialogContent className="max-w-md">
          {recipe?.spec && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">{recipe.name}</DialogTitle>
                <DialogDescription>Ficha técnica</DialogDescription>
              </DialogHeader>
              <dl className="space-y-4 text-base">
                <div><dt className="text-sm font-semibold text-muted-foreground">Cristalería</dt><dd>{recipe.spec.glass}</dd></div>
                <div>
                  <dt className="text-sm font-semibold text-muted-foreground">Medidas</dt>
                  <dd><ul className="num mt-1 space-y-1">{recipe.spec.measures.map((m) => <li key={m}>{m}</li>)}</ul></dd>
                </div>
                <div><dt className="text-sm font-semibold text-muted-foreground">Garnitura</dt><dd>{recipe.spec.garnish}</dd></div>
              </dl>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

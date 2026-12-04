import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft, BellRing, Flame, Receipt, Search, Send, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStaff } from "@/features/auth/session";
import { lineTotal, orderTotals, round2, splitBySeat, splitEqual } from "@/features/core/logic";
import { makeItem } from "@/features/core/seed";
import { dispatch, useDomain } from "@/features/core/store";
import type { ItemStatus, MenuItem, Order, OrderItem } from "@/features/core/types";
import { cn } from "@/lib/utils";
import { money, uid } from "@/shared/format";

const COURSE_LABEL = ["Bebidas", "1er tiempo · Entradas", "2do tiempo · Fuertes", "3er tiempo · Postres"] as const;
const ITEM_STATUS: Record<ItemStatus, { label: string; cls: string }> = {
  BORRADOR: { label: "Sin enviar", cls: "border-dashed border-input text-muted-foreground" },
  RETENIDO: { label: "En espera", cls: "border-input bg-muted text-foreground" },
  EN_PREPARACION: { label: "Preparando", cls: "border-warning bg-warning/25 text-foreground" },
  HECHO: { label: "Preparando", cls: "border-warning bg-warning/25 text-foreground" },
  LISTO: { label: "Listo", cls: "border-crimson bg-crimson text-crimson-foreground" },
  ENTREGADO: { label: "Entregado", cls: "border-success/60 bg-success/10 text-foreground" },
};
const DONENESS = ["Rojo", "Término medio", "Tres cuartos", "Bien cocido"];

export function OrderScreen({ orderId }: { orderId: string }) {
  const me = useStaff();
  const order = useDomain((d) => d.orders.find((o) => o.id === orderId));
  const menu = useDomain((d) => d.menu);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todo");
  const [seat, setSeat] = useState(1);
  const [view, setView] = useState<"menu" | "ticket">("menu");
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [splitting, setSplitting] = useState(false);
  const back = me.role === "BARMAN" ? "/barra" : "/comedor";

  const categories = useMemo(() => ["Todo", ...new Set(menu.map((m) => m.category))], [menu]);
  const results = menu.filter(
    (m) =>
      (category === "Todo" || m.category === category) &&
      m.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  if (!order) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-xl font-bold">Esta comanda ya no está disponible</h1>
        <Button asChild className="mt-4 h-12"><Link to={back}>Volver</Link></Button>
      </div>
    );
  }

  const open = order.status === "ABIERTA";
  const drafts = order.items.filter((i) => i.status === "BORRADOR");
  const held = order.items.filter((i) => i.status === "RETENIDO");
  const ready = order.items.filter((i) => i.status === "LISTO");
  const nextCourse = held.length ? Math.min(...held.map((i) => i.course)) : null;
  const totals = orderTotals(order);
  const draftTotal = round2(drafts.reduce((s, i) => s + lineTotal(i), 0));

  const add = (m: MenuItem, extra: Partial<OrderItem> = {}) => {
    dispatch({ type: "order/addItem", orderId, item: makeItem(m, uid(), Math.min(seat, order.guests), extra) });
    toast(`${m.name} · asiento ${Math.min(seat, order.guests)}`, { duration: 1200 });
  };
  const chip = "touch shrink-0 rounded-full border px-4 text-sm font-medium transition-colors";

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <Link to={back} className="touch inline-flex items-center justify-center rounded-lg border bg-card hover:bg-accent" aria-label="Volver">
          <ArrowLeft className="size-5" />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{order.label}</h1>
          <p className="text-sm text-muted-foreground">
            <span className="num">{order.guests}</span> {order.guests === 1 ? "comensal" : "comensales"}
            {!open && ` · ${order.status === "PAGADA" ? "Cuenta pagada" : "Cuenta anulada"}`}
          </p>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2 lg:hidden">
        {(["menu", "ticket"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("touch rounded-lg border text-sm font-semibold", view === v ? "border-foreground bg-foreground text-background" : "bg-card")}>
            {v === "menu" ? "Menú" : `Comanda (${order.items.length})`}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section className={cn("space-y-3", view !== "menu" && "hidden lg:block")} aria-label="Menú">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar platillo o bebida" aria-label="Buscar en el menú" className="h-12 pl-10 text-base" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((c) => (
              <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={cn(chip, category === c ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent")}>
                {c}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="shrink-0 text-sm text-muted-foreground">Asiento</span>
            {Array.from({ length: order.guests }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" aria-pressed={seat === n} aria-label={`Asiento ${n}`} onClick={() => setSeat(n)} className={cn("touch num shrink-0 rounded-lg border font-bold", seat === n ? "border-foreground bg-foreground text-background" : "bg-card")}>
                {n}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {results.map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={!open}
                onClick={() => (m.station === "COCINA" ? setEditing(m) : add(m))}
                className="flex min-h-20 flex-col justify-between rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary hover:bg-accent disabled:opacity-50"
              >
                <span className="text-sm leading-tight font-semibold">{m.name}</span>
                <span className="num mt-2 text-sm text-muted-foreground">{money(m.price)}</span>
              </button>
            ))}
            {results.length === 0 && <p className="col-span-full py-8 text-center text-sm text-muted-foreground">Nada coincide con “{query}”.</p>}
          </div>
        </section>

        <section className={cn("rounded-xl border bg-card lg:sticky lg:top-20 lg:self-start", view !== "ticket" && "hidden lg:block")} aria-label="Comanda">
          <div className="max-h-[55vh] overflow-auto p-4">
            {order.items.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">Toca un platillo para empezar la comanda.</p>}
            {[0, 1, 2, 3].map((course) => {
              const items = order.items.filter((i) => i.course === course);
              if (items.length === 0) return null;
              return (
                <div key={course} className="mb-4 last:mb-0">
                  <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{COURSE_LABEL[course]}</p>
                  <ul className="space-y-2">
                    {items.map((i) => (
                      <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium">
                            <span className="num text-muted-foreground">A{i.seat}</span> {i.name}
                          </p>
                          {i.mods.length > 0 && <p className="text-xs text-muted-foreground">{i.mods.join(" · ")}</p>}
                          {i.allergy && (
                            <p className="mt-0.5 inline-flex items-center gap-1 rounded bg-crimson px-1.5 py-0.5 text-xs font-semibold text-crimson-foreground">
                              <AlertTriangle className="size-3" /> {i.allergy}
                            </p>
                          )}
                          <span className={cn("mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium", ITEM_STATUS[i.status].cls)}>
                            {ITEM_STATUS[i.status].label}
                          </span>
                        </div>
                        <div className="flex items-start gap-1">
                          <span className="num pt-0.5">{money(lineTotal(i))}</span>
                          {i.status === "BORRADOR" && (
                            <button type="button" className="rounded-md p-1.5 text-danger hover:bg-danger-surface" onClick={() => dispatch({ type: "order/removeItem", orderId, itemId: i.id })} aria-label={`Quitar ${i.name}`}>
                              <Trash2 className="size-4" />
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <div className="space-y-2 border-t p-4">
            {order.discountPct > 0 && (
              <p className="flex justify-between text-sm text-muted-foreground"><span>Descuento {order.discountPct}%</span><span className="num">−{money(totals.discount)}</span></p>
            )}
            <p className="flex items-baseline justify-between">
              <span className="text-sm text-muted-foreground">Total enviado</span>
              <span className="num text-2xl font-bold">{money(totals.total)}</span>
            </p>
            {open && (
              <>
                <Button className="h-12 w-full text-base font-semibold" disabled={drafts.length === 0} onClick={() => { dispatch({ type: "order/send", orderId }); toast.success("Comanda enviada a cocina y barra"); }}>
                  <Send /> Enviar comanda{drafts.length > 0 && ` (${drafts.length} · ${money(draftTotal)})`}
                </Button>
                {nextCourse !== null && (
                  <Button variant="secondary" className="h-12 w-full border" onClick={() => dispatch({ type: "order/fireNext", orderId })}>
                    <Flame /> Marchar {COURSE_LABEL[nextCourse]?.split(" · ")[1]?.toLowerCase()}
                  </Button>
                )}
                {ready.length > 0 && (
                  <Button variant="secondary" className="h-12 w-full border" onClick={() => dispatch({ type: "order/deliver", orderId })}>
                    <BellRing /> Entregar {ready.length} {ready.length === 1 ? "listo" : "listos"}
                  </Button>
                )}
                <Button variant="outline" className="h-12 w-full" disabled={totals.subtotal === 0} onClick={() => setSplitting(true)}>
                  <Receipt /> Cuenta y división
                </Button>
              </>
            )}
          </div>
        </section>
      </div>

      {editing && <ItemDialog item={editing} seat={Math.min(seat, order.guests)} close={() => setEditing(null)} onAdd={(extra) => add(editing, extra)} />}
      <SplitDialog order={order} open={splitting} onOpenChange={setSplitting} />
    </div>
  );
}

function ItemDialog({ item, seat, close, onAdd }: { item: MenuItem; seat: number; close: () => void; onAdd: (extra: Partial<OrderItem>) => void }) {
  const [doneness, setDoneness] = useState("Término medio");
  const [without, setWithout] = useState<string[]>([]);
  const [extras, setExtras] = useState<string[]>([]);
  const [allergy, setAllergy] = useState("");
  const [qty, setQty] = useState(1);
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const extrasTotal = item.extras.filter((e) => extras.includes(e.name)).reduce((s, e) => s + e.price, 0);
  const pill = "touch rounded-lg border px-3 text-sm font-medium";

  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">{item.name}</DialogTitle>
          <DialogDescription>Asiento {seat} · {COURSE_LABEL[item.course]}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {item.doneness && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Término de cocción</legend>
              <div className="grid grid-cols-2 gap-2">
                {DONENESS.map((d) => (
                  <button key={d} type="button" aria-pressed={doneness === d} onClick={() => setDoneness(d)} className={cn(pill, doneness === d ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{d}</button>
                ))}
              </div>
            </fieldset>
          )}
          {item.removable.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Sin ingredientes</legend>
              <div className="flex flex-wrap gap-2">
                {item.removable.map((r) => (
                  <button key={r} type="button" aria-pressed={without.includes(r)} onClick={() => setWithout((l) => toggle(l, r))} className={cn(pill, without.includes(r) ? "border-foreground bg-foreground text-background" : "bg-card")}>Sin {r}</button>
                ))}
              </div>
            </fieldset>
          )}
          {item.extras.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-semibold">Extras con cargo</legend>
              {item.extras.map((e) => (
                <label key={e.name} className="touch flex items-center justify-between gap-3 rounded-lg border px-3">
                  <span className="flex items-center gap-3 text-sm">
                    <Checkbox className="size-5" checked={extras.includes(e.name)} onCheckedChange={() => setExtras((l) => toggle(l, e.name))} /> {e.name}
                  </span>
                  <span className="num text-sm text-muted-foreground">+{money(e.price)}</span>
                </label>
              ))}
            </fieldset>
          )}
          <div className="space-y-2">
            <Label htmlFor="allergy" className="flex items-center gap-1.5"><AlertTriangle className="size-4 text-crimson" /> Alergia del comensal</Label>
            <Input id="allergy" className="h-12" placeholder="Ej. nueces, mariscos, gluten" value={allergy} onChange={(e) => setAllergy(e.target.value)} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Cantidad</span>
            <div className="flex items-center gap-3">
              <button type="button" className={pill} onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Menos">−</button>
              <span className="num w-6 text-center text-lg font-bold">{qty}</span>
              <button type="button" className={pill} onClick={() => setQty((q) => q + 1)} aria-label="Más">+</button>
            </div>
          </div>
          <Button
            className="h-12 w-full text-base font-semibold"
            onClick={() => {
              onAdd({
                qty,
                extrasTotal,
                extras: item.extras.filter((extra) => extras.includes(extra.name)),
                mods: [...(item.doneness ? [doneness] : []), ...without.map((w) => `Sin ${w}`), ...extras.map((e) => `Extra ${e.toLowerCase()}`)],
                allergy: allergy.trim() ? `Alergia: ${allergy.trim()}` : null,
              });
              close();
            }}
          >
            Agregar · <span className="num">{money((item.price + extrasTotal) * qty)}</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SplitDialog({ order, open, onOpenChange }: { order: Order; open: boolean; onOpenChange: (o: boolean) => void }) {
  const totals = orderTotals(order);
  const [parts, setParts] = useState(Math.max(2, order.guests));
  const [picked, setPicked] = useState<string[]>([]);
  const items = order.items.filter((i) => i.status !== "BORRADOR");
  const factor = 1 - order.discountPct / 100;
  const pickedTotal = round2(items.filter((i) => picked.includes(i.id)).reduce((s, i) => s + lineTotal(i), 0) * factor);
  const row = "flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Cuenta de {order.label}</DialogTitle>
          <DialogDescription>Total <span className="num font-semibold text-foreground">{money(totals.total)}</span>. Elige cómo dividirla.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="asiento">
          <TabsList className="grid h-12 w-full grid-cols-3">
            <TabsTrigger value="asiento" className="h-10">Por asiento</TabsTrigger>
            <TabsTrigger value="iguales" className="h-10">Partes iguales</TabsTrigger>
            <TabsTrigger value="articulos" className="h-10">Por artículos</TabsTrigger>
          </TabsList>
          <TabsContent value="asiento" className="space-y-2 pt-3">
            {splitBySeat(order).map((s) => (
              <p key={s.seat} className={row}><span>Asiento {s.seat}</span><span className="num font-semibold">{money(s.amount)}</span></p>
            ))}
          </TabsContent>
          <TabsContent value="iguales" className="space-y-3 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Personas</span>
              <div className="flex items-center gap-3">
                <button type="button" className="touch rounded-lg border" onClick={() => setParts((p) => Math.max(2, p - 1))} aria-label="Menos personas">−</button>
                <span className="num w-6 text-center text-lg font-bold">{parts}</span>
                <button type="button" className="touch rounded-lg border" onClick={() => setParts((p) => p + 1)} aria-label="Más personas">+</button>
              </div>
            </div>
            {splitEqual(totals.total, parts).map((amount, i) => (
              <p key={i} className={row}><span>Persona {i + 1}</span><span className="num font-semibold">{money(amount)}</span></p>
            ))}
          </TabsContent>
          <TabsContent value="articulos" className="space-y-2 pt-3">
            {items.map((i) => (
              <label key={i.id} className={cn(row, "touch cursor-pointer gap-3")}>
                <span className="flex min-w-0 items-center gap-3">
                  <Checkbox className="size-5" checked={picked.includes(i.id)} onCheckedChange={() => setPicked((l) => (l.includes(i.id) ? l.filter((x) => x !== i.id) : [...l, i.id]))} />
                  <span className="truncate">{i.name}</span>
                </span>
                <span className="num">{money(lineTotal(i))}</span>
              </label>
            ))}
            <p className={cn(row, "bg-muted font-semibold")}><span>Seleccionado</span><span className="num">{money(pickedTotal)}</span></p>
            <p className={row}><span>Resto de la cuenta</span><span className="num">{money(round2(totals.total - pickedTotal))}</span></p>
          </TabsContent>
        </Tabs>
        {order.tableId && (
          <Button className="h-12 w-full text-base font-semibold" onClick={() => { dispatch({ type: "order/requestBill", orderId: order.id }); onOpenChange(false); toast.success("Cuenta solicitada a caja"); }}>
            Pedir la cuenta a caja
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}

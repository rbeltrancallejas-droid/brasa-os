import { AlertTriangle, PackagePlus, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { recipeCost, round2, stockLevel, stockOf, type StockLevel } from "@/features/core/logic";
import { dispatch, staffName, useDomain } from "@/features/core/store";
import type { Ingredient, WasteReason } from "@/features/core/types";
import { cn } from "@/lib/utils";
import { clock, money } from "@/shared/format";

const LEVEL: Record<StockLevel, { label: string; cls: string }> = {
  OK: { label: "En orden", cls: "bg-success/15 text-foreground" },
  BAJO: { label: "Bajo mínimo", cls: "bg-warning text-warning-foreground" },
  CRITICO: { label: "Crítico", cls: "bg-crimson text-crimson-foreground" },
};
const REASONS: Record<WasteReason, string> = { DESPERDICIO: "Desperdicio", ROTURA: "Rotura", CADUCIDAD: "Caducidad" };
const qty = (n: number) => n.toLocaleString("es-MX", { maximumFractionDigits: 1 });
const positive = (v: string) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function InventoryScreen() {
  const ingredients = useDomain((d) => d.ingredients);
  const menu = useDomain((d) => d.menu);
  const waste = useDomain((d) => d.waste);
  const pos = useDomain((d) => d.purchaseOrders);
  const staff = useDomain((d) => d.staff);
  const [wasting, setWasting] = useState<Ingredient | null>(null);
  const [receiving, setReceiving] = useState<Ingredient | null>(null);
  const low = ingredients.filter((i) => stockLevel(i) !== "OK");
  const name = (id: string) => ingredients.find((i) => i.id === id)?.name ?? id;
  const th = "px-3 py-2 text-left font-medium text-muted-foreground";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Inventario</h1>
          <p className="text-sm text-muted-foreground">El stock baja solo cuando una comanda llega a cocina o barra.</p>
        </div>
        {low.length > 0 && (
          <p className="flex items-center gap-2 rounded-lg border border-warning bg-warning/20 px-3 py-2 text-sm font-medium">
            <AlertTriangle className="size-4" /> <span className="num">{low.length}</span> insumos bajo mínimo
          </p>
        )}
      </div>

      <Tabs defaultValue="insumos">
        <TabsList className="h-12">
          <TabsTrigger value="insumos" className="h-10">Insumos</TabsTrigger>
          <TabsTrigger value="recetas" className="h-10">Escandallos</TabsTrigger>
          <TabsTrigger value="mermas" className="h-10">Mermas</TabsTrigger>
          <TabsTrigger value="compras" className="h-10">Compras</TabsTrigger>
        </TabsList>

        <TabsContent value="insumos" className="pt-3">
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full min-w-[46rem] text-sm">
              <thead className="border-b bg-muted/50">
                <tr><th className={th}>Insumo</th><th className={cn(th, "text-right")}>Stock</th><th className={cn(th, "text-right")}>En compra</th><th className={cn(th, "text-right")}>Mínimo</th><th className={th}>Estado</th><th className={th}>Caduca primero</th><th className={cn(th, "text-right")}>Valor</th><th className={th}><span className="sr-only">Acciones</span></th></tr>
              </thead>
              <tbody>
                {ingredients.map((i) => {
                  const stock = stockOf(i);
                  const level = LEVEL[stockLevel(i)];
                  const first = [...i.lots].sort((a, b) => a.expires.localeCompare(b.expires))[0];
                  return (
                    <tr key={i.id} className="border-b last:border-0">
                      <td className="px-3 py-2 font-medium">{i.name}</td>
                      <td className="num px-3 py-2 text-right">{qty(stock)} {i.unit}</td>
                      <td className="num px-3 py-2 text-right text-muted-foreground">{qty(stock / i.factor)} {i.purchaseUnit}</td>
                      <td className="num px-3 py-2 text-right text-muted-foreground">{qty(i.min)} {i.unit}</td>
                      <td className="px-3 py-2"><span className={cn("rounded-full px-2 py-1 text-xs font-semibold", level.cls)}>{level.label}</span></td>
                      <td className="num px-3 py-2 text-muted-foreground">{first ? `${first.expires} · ${qty(first.qty)} ${i.unit}` : "Sin lotes"}</td>
                      <td className="num px-3 py-2 text-right">{money(stock * i.cost)}</td>
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-1">
                          <Button variant="outline" className="h-10" onClick={() => setReceiving(i)}>Recibir</Button>
                          <Button variant="ghost" className="h-10" onClick={() => setWasting(i)}>Merma</Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="recetas" className="pt-3">
          <div className="overflow-x-auto rounded-xl border bg-card">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="border-b bg-muted/50">
                <tr><th className={th}>Platillo</th><th className={th}>Receta por porción</th><th className={cn(th, "text-right")}>Costo</th><th className={cn(th, "text-right")}>Precio</th><th className={cn(th, "text-right")}>Margen</th></tr>
              </thead>
              <tbody>
                {menu.map((m) => {
                  const cost = recipeCost(m, ingredients);
                  return (
                    <tr key={m.id} className="border-b last:border-0">
                      <td className="px-3 py-2 font-medium">{m.name}</td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {m.recipe.map((r) => {
                          const ing = ingredients.find((i) => i.id === r.ingredientId);
                          return `${qty(r.qty)} ${ing?.unit ?? ""} ${ing?.name.toLowerCase() ?? ""}`;
                        }).join(" · ")}
                      </td>
                      <td className="num px-3 py-2 text-right">{money(cost)}</td>
                      <td className="num px-3 py-2 text-right">{money(m.price)}</td>
                      <td className="num px-3 py-2 text-right font-semibold">{Math.round(((m.price - cost) / m.price) * 100)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="mermas" className="pt-3">
          <ul className="divide-y rounded-xl border bg-card">
            {waste.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">Sin mermas registradas.</li>}
            {waste.map((w) => {
              const ing = ingredients.find((i) => i.id === w.ingredientId);
              return (
                <li key={w.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{ing?.name} · {REASONS[w.reason]}</p>
                    <p className="truncate text-muted-foreground">{w.note} · {staffName({ staff }, w.by)} · <span className="num">{clock(w.at)}</span></p>
                  </div>
                  <span className="num text-right">{qty(w.qty)} {ing?.unit}<br /><span className="text-muted-foreground">{money(w.qty * (ing?.cost ?? 0))}</span></span>
                </li>
              );
            })}
          </ul>
        </TabsContent>

        <TabsContent value="compras" className="space-y-4 pt-3">
          {low.length > 0 && (
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-4">
              <p className="min-w-0 text-sm"><span className="font-semibold">Sugerencia de reposición:</span> {low.map((i) => i.name).join(", ")}.</p>
              <Button
                className="h-12 font-semibold"
                onClick={() => {
                  dispatch({
                    type: "po/create",
                    supplier: "Reposición de mínimos",
                    lines: low.map((i) => ({ ingredientId: i.id, qty: Math.max(1, Math.ceil((i.min * 2 - stockOf(i)) / i.factor)) })),
                  });
                  toast.success("Borrador de orden de compra creado");
                }}
              >
                <PackagePlus /> Crear borrador
              </Button>
            </div>
          )}
          <ul className="space-y-3">
            {pos.length === 0 && <li className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Sin órdenes de compra.</li>}
            {pos.map((po) => (
              <li key={po.id} className="rounded-xl border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-display font-bold">{po.supplier}</p>
                  <span className={cn("rounded-full px-2 py-1 text-xs font-semibold", po.status === "BORRADOR" ? "bg-warning text-warning-foreground" : "bg-success/15")}>
                    {po.status === "BORRADOR" ? "Borrador sin enviar" : "Enviada"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {po.lines.map((l) => {
                    const ing = ingredients.find((i) => i.id === l.ingredientId);
                    return `${qty(l.qty)} ${ing?.purchaseUnit ?? ""} de ${name(l.ingredientId).toLowerCase()}`;
                  }).join(" · ")}
                </p>
                {po.status === "BORRADOR" && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button className="h-12 font-semibold" onClick={() => { dispatch({ type: "po/send", poId: po.id }); toast.success("Orden enviada al proveedor"); }}><Send /> Enviar a proveedor</Button>
                    <button type="button" className="danger-zone touch inline-flex items-center gap-2 rounded-md px-3 text-sm font-semibold" onClick={() => dispatch({ type: "po/discard", poId: po.id })}>
                      <Trash2 className="size-4" /> Descartar borrador
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>

      {wasting && <WasteDialog ingredient={wasting} close={() => setWasting(null)} />}
      {receiving && <ReceiveDialog ingredient={receiving} close={() => setReceiving(null)} />}
    </div>
  );
}

function WasteDialog({ ingredient, close }: { ingredient: Ingredient; close: () => void }) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState<WasteReason>("DESPERDICIO");
  const [note, setNote] = useState("");
  const value = positive(amount);
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Merma de {ingredient.name.toLowerCase()}</DialogTitle>
          <DialogDescription>Hay <span className="num">{qty(stockOf(ingredient))} {ingredient.unit}</span>. Se descuenta del lote que caduca primero.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="waste-qty">Cantidad ({ingredient.unit})</Label>
          <Input id="waste-qty" inputMode="decimal" className="num h-12 text-lg" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="waste-reason">Motivo</Label>
          <Select value={reason} onValueChange={(v) => setReason(v as WasteReason)}>
            <SelectTrigger id="waste-reason" className="h-12"><SelectValue /></SelectTrigger>
            <SelectContent>{(Object.keys(REASONS) as WasteReason[]).map((r) => <SelectItem key={r} value={r}>{REASONS[r]}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="waste-note">Justificación</Label>
          <Input id="waste-note" className="h-12" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <Button className="h-12 font-semibold" disabled={value <= 0 || value > stockOf(ingredient) || !note.trim()} onClick={() => { dispatch({ type: "inv/waste", ingredientId: ingredient.id, qty: round2(value), reason, note: note.trim() }); toast.success("Merma registrada"); close(); }}>
          Registrar merma
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function ReceiveDialog({ ingredient, close }: { ingredient: Ingredient; close: () => void }) {
  const [amount, setAmount] = useState("");
  const [expires, setExpires] = useState("");
  const value = positive(amount);
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Recibir {ingredient.name.toLowerCase()}</DialogTitle>
          <DialogDescription>1 {ingredient.purchaseUnit} = <span className="num">{qty(ingredient.factor)} {ingredient.unit}</span>. Entra como un lote nuevo.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="rec-qty">Cantidad ({ingredient.purchaseUnit})</Label>
          <Input id="rec-qty" inputMode="decimal" className="num h-12 text-lg" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <p className="num text-sm text-muted-foreground">= {qty(value * ingredient.factor)} {ingredient.unit}</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="rec-exp">Fecha de caducidad</Label>
          <Input id="rec-exp" type="date" className="num h-12" value={expires} onChange={(e) => setExpires(e.target.value)} />
        </div>
        <Button className="h-12 font-semibold" disabled={value <= 0 || !expires} onClick={() => { dispatch({ type: "inv/receive", ingredientId: ingredient.id, qty: value, expires }); toast.success("Mercancía recibida"); close(); }}>
          Guardar recepción
        </Button>
      </DialogContent>
    </Dialog>
  );
}

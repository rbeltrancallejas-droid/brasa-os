import { orderTotals, recipeCost, round2, stockLevel } from "@/features/core/logic";
import { staffName, useDomain } from "@/features/core/store";
import type { AuditEntry } from "@/features/core/types";
import { cn } from "@/lib/utils";
import { clock, money } from "@/shared/format";

const AUDIT_LABEL: Record<AuditEntry["kind"], string> = {
  DESCUENTO: "Descuento", ANULACION: "Anulación", CIERRE_CAJA: "Cierre de caja", SESION: "Sesión", CAJA: "Caja",
};
const CLASS_STYLE: Record<string, string> = {
  Estrella: "bg-success/15", Popular: "bg-info/15", Enigma: "bg-warning text-warning-foreground", Rezagado: "bg-muted text-muted-foreground",
};

export function AdminScreen() {
  const d = useDomain();
  const paid = d.orders.filter((o) => o.status === "PAGADA");
  const net = round2(paid.reduce((s, o) => s + orderTotals(o).total, 0));
  const tips = round2(paid.reduce((s, o) => s + o.tip, 0));
  const tableTurns = paid.filter((o) => o.tableId).length;
  const openShifts = d.shifts.filter((s) => s.status === "ABIERTO").length;
  const critical = d.ingredients.filter((i) => stockLevel(i) === "CRITICO").length;

  const ranking = d.staff
    .filter((s) => s.role === "MESERO")
    .map((s) => {
      const mine = paid.filter((o) => o.waiterId === s.id);
      return { name: s.name, total: round2(mine.reduce((a, o) => a + orderTotals(o).total, 0)), count: mine.length };
    })
    .sort((a, b) => b.total - a.total);
  const top = Math.max(1, ...ranking.map((r) => r.total));

  const sold = new Map<string, number>();
  for (const o of paid) for (const i of o.items) sold.set(i.menuItemId, (sold.get(i.menuItemId) ?? 0) + i.qty);
  const engineering = d.menu.map((m) => ({ item: m, qty: sold.get(m.id) ?? 0, margin: round2(m.price - recipeCost(m, d.ingredients)) }));
  const avgQty = engineering.reduce((s, e) => s + e.qty, 0) / Math.max(1, engineering.length);
  const avgMargin = engineering.reduce((s, e) => s + e.margin, 0) / Math.max(1, engineering.length);
  const classify = (qty: number, margin: number) =>
    qty >= avgQty ? (margin >= avgMargin ? "Estrella" : "Popular") : margin >= avgMargin ? "Enigma" : "Rezagado";
  engineering.sort((a, b) => b.qty * b.margin - a.qty * a.margin);

  const kpis = [
    { label: "Ventas netas", value: money(net) },
    { label: "Ticket promedio", value: money(paid.length ? net / paid.length : 0) },
    { label: "Rotación de mesas", value: (tableTurns / Math.max(1, d.tables.length)).toFixed(2) },
    { label: "Propinas", value: money(tips) },
    { label: "Cajas abiertas", value: String(openShifts) },
    { label: "Insumos críticos", value: String(critical) },
  ];
  const th = "px-3 py-2 text-left font-medium text-muted-foreground";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Panel del día</h1>
        <p className="text-sm text-muted-foreground">Se actualiza con cada comanda, cobro y movimiento.</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border bg-card p-4">
            <dt className="text-xs text-muted-foreground">{k.label}</dt>
            <dd className="num mt-1 text-2xl font-bold">{k.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-bold">Ventas por mesero</h2>
          <ul className="mt-4 space-y-4">
            {ranking.map((r, i) => (
              <li key={r.name}>
                <p className="flex justify-between gap-3 text-sm">
                  <span className="truncate font-medium"><span className="num text-muted-foreground">{i + 1}.</span> {r.name}</span>
                  <span className="num shrink-0">{money(r.total)} · {r.count} {r.count === 1 ? "cuenta" : "cuentas"}</span>
                </p>
                <div className="mt-1.5 h-2.5 rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(r.total / top) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border bg-card p-5">
          <h2 className="text-lg font-bold">Ingeniería de menú</h2>
          <p className="text-sm text-muted-foreground">Margen por porción frente a popularidad.</p>
          <div className="mt-3 max-h-80 overflow-auto">
            <table className="w-full min-w-[30rem] text-sm">
              <thead className="sticky top-0 border-b bg-card">
                <tr><th className={th}>Platillo</th><th className={cn(th, "text-right")}>Vendidos</th><th className={cn(th, "text-right")}>Margen</th><th className={th}>Clase</th></tr>
              </thead>
              <tbody>
                {engineering.map((e) => {
                  const cls = classify(e.qty, e.margin);
                  return (
                    <tr key={e.item.id} className="border-b last:border-0">
                      <td className="px-3 py-2 font-medium">{e.item.name}</td>
                      <td className="num px-3 py-2 text-right">{e.qty}</td>
                      <td className="num px-3 py-2 text-right">{money(e.margin)}</td>
                      <td className="px-3 py-2"><span className={cn("rounded-full px-2 py-1 text-xs font-semibold", CLASS_STYLE[cls])}>{cls}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-bold">Bitácora de auditoría</h2>
        <p className="text-sm text-muted-foreground">Solo se agregan registros; nadie puede editarlos ni borrarlos.</p>
        <ul className="mt-3 max-h-96 divide-y overflow-auto">
          {d.audit.map((a) => (
            <li key={a.id} className="grid grid-cols-[6rem_7.5rem_minmax(0,1fr)] gap-3 py-2.5 text-sm">
              <span className="num text-muted-foreground">{clock(a.at)}</span>
              <span className="font-semibold">{AUDIT_LABEL[a.kind]}</span>
              <span className="min-w-0">{a.detail} <span className="text-muted-foreground">· {staffName(d, a.by)}</span></span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

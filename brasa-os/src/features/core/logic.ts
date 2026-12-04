import type {
  CashShift,
  Domain,
  Ingredient,
  MenuItem,
  Order,
  OrderItem,
  PayMethod,
  Station,
} from "./types";

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Items that count towards the bill: everything already sent to a station. */
export const billable = (o: Order): OrderItem[] => o.items.filter((i) => i.status !== "BORRADOR");

export const lineTotal = (i: OrderItem) => (i.price + i.extrasTotal) * i.qty;

export function orderTotals(o: Order) {
  const subtotal = round2(billable(o).reduce((s, i) => s + lineTotal(i), 0));
  const discount = round2((subtotal * o.discountPct) / 100);
  return { subtotal, discount, total: round2(subtotal - discount) };
}

/** Splits a total into n parts that add up exactly, giving leftover cents to the first parts. */
export function splitEqual(total: number, parts: number): number[] {
  const n = Math.max(1, Math.floor(parts));
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / n);
  const extra = cents - base * n;
  return Array.from({ length: n }, (_, i) => (base + (i < extra ? 1 : 0)) / 100);
}

export function splitBySeat(o: Order): { seat: number; amount: number }[] {
  const bySeat = new Map<number, number>();
  for (const i of billable(o)) bySeat.set(i.seat, (bySeat.get(i.seat) ?? 0) + lineTotal(i));
  const factor = 1 - o.discountPct / 100;
  return [...bySeat.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([seat, amount]) => ({ seat, amount: round2(amount * factor) }));
}

export function changeDue(cashReceived: number, cashOwed: number): number {
  return round2(Math.max(0, cashReceived - cashOwed));
}

export interface ShiftSummary {
  sales: Record<PayMethod, number>;
  tips: Record<PayMethod, number>;
  entradas: number;
  salidas: number;
  devoluciones: number;
  closedOrders: number;
  expectedCash: number;
  expectedCard: number;
  expectedTransfer: number;
}

/**
 * Cash expected in the drawer = opening float + cash sales − petty cash outs − refunds
 * (+ cash put in). Tips are kept apart: they are handed out, not sales.
 */
export function expectedCash(input: {
  openingFloat: number;
  cashSales: number;
  salidas: number;
  devoluciones: number;
  entradas?: number;
}): number {
  return round2(
    input.openingFloat +
      input.cashSales +
      (input.entradas ?? 0) -
      input.salidas -
      input.devoluciones,
  );
}

export function shiftSummary(d: Pick<Domain, "orders">, shift: CashShift): ShiftSummary {
  const sales: Record<PayMethod, number> = { EFECTIVO: 0, TARJETA: 0, TRANSFERENCIA: 0 };
  const tips: Record<PayMethod, number> = { EFECTIVO: 0, TARJETA: 0, TRANSFERENCIA: 0 };
  let closedOrders = 0;
  for (const o of d.orders) {
    if (o.shiftId !== shift.id || o.status !== "PAGADA") continue;
    closedOrders += 1;
    for (const p of o.payments) sales[p.method] = round2(sales[p.method] + p.amount);
    if (o.tipMethod) tips[o.tipMethod] = round2(tips[o.tipMethod] + o.tip);
  }
  const sum = (kind: string) =>
    round2(shift.movements.filter((m) => m.kind === kind).reduce((s, m) => s + m.amount, 0));
  const entradas = sum("ENTRADA");
  const salidas = sum("SALIDA");
  const devoluciones = sum("DEVOLUCION");
  return {
    sales,
    tips,
    entradas,
    salidas,
    devoluciones,
    closedOrders,
    expectedCash: expectedCash({
      openingFloat: shift.openingFloat,
      cashSales: sales.EFECTIVO,
      salidas,
      devoluciones,
      entradas,
    }),
    expectedCard: round2(sales.TARJETA + tips.TARJETA),
    expectedTransfer: round2(sales.TRANSFERENCIA + tips.TRANSFERENCIA),
  };
}

/** Positive = sobrante, negative = faltante. */
export const difference = (counted: number, expected: number) => round2(counted - expected);

export const stockOf = (ing: Ingredient) => round2(ing.lots.reduce((s, l) => s + l.qty, 0));

export type StockLevel = "OK" | "BAJO" | "CRITICO";
export function stockLevel(ing: Ingredient): StockLevel {
  const stock = stockOf(ing);
  if (stock <= ing.critical) return "CRITICO";
  if (stock <= ing.min) return "BAJO";
  return "OK";
}

/** PEPS / FIFO: takes from the lot that expires first. Mutates the lots it is given. */
export function consumeFifo(ing: Ingredient, qty: number): void {
  let left = qty;
  ing.lots.sort((a, b) => a.expires.localeCompare(b.expires));
  for (const lot of ing.lots) {
    if (left <= 0) break;
    const take = Math.min(lot.qty, left);
    lot.qty = round2(lot.qty - take);
    left = round2(left - take);
  }
  ing.lots = ing.lots.filter((l) => l.qty > 0);
}

export function recipeCost(item: MenuItem, ingredients: Ingredient[]): number {
  return round2(
    item.recipe.reduce((s, r) => {
      const ing = ingredients.find((i) => i.id === r.ingredientId);
      return s + (ing ? ing.cost * r.qty : 0);
    }, 0),
  );
}

export type Sla = "EN_TIEMPO" | "ATENCION" | "RETRASADO";
const SLA_MIN: Record<Station, [number, number]> = { COCINA: [10, 18], BARRA: [4, 8] };
export function slaLevel(elapsedMs: number, station: Station): Sla {
  const [warn, late] = SLA_MIN[station];
  const min = elapsedMs / 60000;
  if (min >= late) return "RETRASADO";
  if (min >= warn) return "ATENCION";
  return "EN_TIEMPO";
}

export function avgPrepMinutes(d: Pick<Domain, "orders">, station: Station): number | null {
  const times: number[] = [];
  for (const o of d.orders)
    for (const i of o.items)
      if (i.station === station && i.firedAt !== null && i.readyAt !== null)
        times.push(i.readyAt - i.firedAt);
  if (times.length === 0) return null;
  return round2(times.reduce((a, b) => a + b, 0) / times.length / 60000);
}

export const inPrep = (o: Order, station: Station) =>
  o.items.filter(
    (i) => i.station === station && (i.status === "EN_PREPARACION" || i.status === "HECHO"),
  );

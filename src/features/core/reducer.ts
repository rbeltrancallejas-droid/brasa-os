import { consumeFifo, inPrep } from "./logic";
import type { DiningTable, Domain, DomainEvent, Order, OrderItem } from "./types";

function fire(d: Domain, items: OrderItem[], at: number) {
  for (const item of items) {
    item.status = "EN_PREPARACION";
    item.firedAt = at;
    // Escandallo: theoretical stock drops the moment the item reaches its station.
    const recipe = d.menu.find((m) => m.id === item.menuItemId)?.recipe ?? [];
    for (const r of recipe) {
      const ing = d.ingredients.find((i) => i.id === r.ingredientId);
      if (ing) consumeFifo(ing, r.qty * item.qty);
    }
  }
}

function releaseTable(d: Domain, table: DiningTable | undefined) {
  if (!table) return;
  for (const t of d.tables) {
    if (t.id !== table.id && t.mergedInto !== table.id) continue;
    t.status = "POR_LIMPIAR";
    t.orderId = null;
    t.guests = 0;
    t.seatedAt = null;
    t.waiterId = null;
    t.mergedInto = null;
  }
}

const KITCHEN_FIRED = new Set(["EN_PREPARACION", "HECHO", "LISTO", "ENTREGADO"]);

/** Pure state transition; called through immer's produce, so it mutates its draft. */
export function applyEvent(d: Domain, ev: DomainEvent): void {
  d.version += 1;
  const table = (id: string | null) => d.tables.find((t) => t.id === id);
  const order = (id: string) => d.orders.find((o) => o.id === id);
  const audit = (kind: Domain["audit"][number]["kind"], detail: string) =>
    d.audit.unshift({ id: `a-${ev.id}`, at: ev.at, by: ev.by, kind, detail });

  switch (ev.type) {
    case "table/seat": {
      const t = table(ev.tableId);
      if (!t || t.orderId) return;
      const o: Order = {
        id: ev.id,
        tableId: t.id,
        label: t.name,
        waiterId: ev.waiterId,
        guests: ev.guests,
        items: [],
        status: "ABIERTA",
        openedAt: ev.at,
        closedAt: null,
        discountPct: 0,
        payments: [],
        tip: 0,
        tipMethod: null,
        shiftId: null,
      };
      d.orders.push(o);
      Object.assign(t, {
        status: "OCUPADA",
        waiterId: ev.waiterId,
        guests: ev.guests,
        seatedAt: ev.at,
        orderId: o.id,
        reservation: null,
      });
      return;
    }
    case "table/status": {
      const t = table(ev.tableId);
      if (!t) return;
      t.status = ev.status;
      if (ev.status === "LIBRE") t.reservation = null;
      return;
    }
    case "table/waiter": {
      const t = table(ev.tableId);
      if (!t) return;
      t.waiterId = ev.waiterId;
      const o = t.orderId ? order(t.orderId) : undefined;
      if (o) o.waiterId = ev.waiterId;
      return;
    }
    case "table/merge": {
      const t = table(ev.tableId);
      const into = table(ev.intoId);
      if (!t || !into || t.orderId) return;
      t.mergedInto = into.id;
      t.status = "OCUPADA";
      t.waiterId = into.waiterId;
      return;
    }
    case "table/unmerge": {
      const t = table(ev.tableId);
      if (!t) return;
      t.mergedInto = null;
      t.status = "LIBRE";
      t.waiterId = null;
      return;
    }
    case "table/reserve": {
      const t = table(ev.tableId);
      if (!t || t.orderId) return;
      t.status = "RESERVADA";
      t.reservation = { name: ev.name, time: ev.time };
      return;
    }
    case "table/transferAll": {
      for (const t of d.tables) if (t.waiterId === ev.fromWaiterId) t.waiterId = ev.toWaiterId;
      for (const o of d.orders)
        if (o.status === "ABIERTA" && o.waiterId === ev.fromWaiterId) o.waiterId = ev.toWaiterId;
      return;
    }
    case "tab/open": {
      d.orders.push({
        id: ev.id,
        tableId: null,
        label: `Barra · ${ev.name}`,
        waiterId: ev.staffId,
        guests: 1,
        items: [],
        status: "ABIERTA",
        openedAt: ev.at,
        closedAt: null,
        discountPct: 0,
        payments: [],
        tip: 0,
        tipMethod: null,
        shiftId: null,
      });
      return;
    }
    case "order/addItem": {
      const o = order(ev.orderId);
      if (o && o.status === "ABIERTA") o.items.push(ev.item);
      return;
    }
    case "order/removeItem": {
      const o = order(ev.orderId);
      if (!o) return;
      o.items = o.items.filter((i) => !(i.id === ev.itemId && i.status === "BORRADOR"));
      return;
    }
    case "order/send": {
      const o = order(ev.orderId);
      if (!o) return;
      const drafts = o.items.filter((i) => i.status === "BORRADOR");
      if (drafts.length === 0) return;
      // Drinks go to the bar right away; food marches by course.
      const kitchen = drafts.filter((i) => i.station === "COCINA");
      const firedCourses = o.items
        .filter((i) => i.station === "COCINA" && KITCHEN_FIRED.has(i.status))
        .map((i) => i.course);
      const threshold =
        firedCourses.length > 0
          ? Math.max(...firedCourses)
          : Math.min(...kitchen.map((i) => i.course));
      const toFire = drafts.filter((i) => i.station === "BARRA" || i.course <= threshold);
      for (const i of drafts) if (!toFire.includes(i)) i.status = "RETENIDO";
      fire(d, toFire, ev.at);
      const t = table(o.tableId);
      if (t && (t.status === "OCUPADA" || t.status === "COMIENDO")) t.status = "ESPERANDO_ORDEN";
      return;
    }
    case "order/fireNext": {
      const o = order(ev.orderId);
      if (!o) return;
      const held = o.items.filter((i) => i.status === "RETENIDO");
      if (held.length === 0) return;
      const next = Math.min(...held.map((i) => i.course));
      fire(
        d,
        held.filter((i) => i.course === next),
        ev.at,
      );
      return;
    }
    case "item/done": {
      const item = order(ev.orderId)?.items.find((i) => i.id === ev.itemId);
      if (!item) return;
      if (item.status === "EN_PREPARACION") {
        item.status = "HECHO";
        item.readyAt = ev.at;
      } else if (item.status === "HECHO") {
        item.status = "EN_PREPARACION";
        item.readyAt = null;
      }
      return;
    }
    case "station/bump": {
      const o = order(ev.orderId);
      if (!o) return;
      const items = inPrep(o, ev.station);
      if (items.length === 0) return;
      for (const i of items) {
        i.status = "LISTO";
        i.readyAt = i.readyAt ?? ev.at;
      }
      d.notices.unshift({
        id: `n-${ev.id}`,
        to: o.waiterId,
        text: `${o.label}: ${ev.station === "COCINA" ? "platillos listos en cocina" : "bebidas listas en barra"}`,
        at: ev.at,
        read: false,
      });
      return;
    }
    case "order/deliver": {
      const o = order(ev.orderId);
      if (!o) return;
      for (const i of o.items) if (i.status === "LISTO") i.status = "ENTREGADO";
      const t = table(o.tableId);
      if (t && t.status === "ESPERANDO_ORDEN") t.status = "COMIENDO";
      return;
    }
    case "order/requestBill": {
      const o = order(ev.orderId);
      const t = o ? table(o.tableId) : undefined;
      if (t) t.status = "ESPERANDO_CUENTA";
      return;
    }
    case "order/discount": {
      const o = order(ev.orderId);
      if (!o || o.status !== "ABIERTA") return;
      o.discountPct = ev.pct;
      audit("DESCUENTO", `${o.label}: ${ev.pct}% · ${ev.reason} · autorizó ${ev.authorizedBy}`);
      return;
    }
    case "order/pay": {
      const o = order(ev.orderId);
      if (!o || o.status !== "ABIERTA") return;
      o.items = o.items.filter((i) => i.status !== "BORRADOR");
      o.status = "PAGADA";
      o.closedAt = ev.at;
      o.payments = ev.payments;
      o.tip = ev.tip;
      o.tipMethod = ev.tipMethod;
      o.shiftId = ev.shiftId;
      releaseTable(d, table(o.tableId));
      return;
    }
    case "order/void": {
      const o = order(ev.orderId);
      if (!o || o.status !== "ABIERTA") return;
      o.status = "ANULADA";
      o.closedAt = ev.at;
      releaseTable(d, table(o.tableId));
      audit("ANULACION", `${o.label}: ${ev.reason} · autorizó ${ev.authorizedBy}`);
      return;
    }
    case "shift/open": {
      if (d.shifts.some((s) => s.status === "ABIERTO")) return;
      d.shifts.push({
        id: ev.id,
        cashierId: ev.cashierId,
        openedAt: ev.at,
        openingFloat: ev.openingFloat,
        movements: [],
        status: "ABIERTO",
        closing: null,
      });
      audit("CAJA", `Apertura de turno con fondo de $${ev.openingFloat.toFixed(2)}`);
      return;
    }
    case "shift/movement": {
      const s = d.shifts.find((x) => x.id === ev.shiftId);
      if (!s || s.status !== "ABIERTO") return;
      s.movements.push({ id: ev.id, kind: ev.kind, amount: ev.amount, note: ev.note, at: ev.at });
      audit("CAJA", `${ev.kind} $${ev.amount.toFixed(2)} · ${ev.note}`);
      return;
    }
    case "shift/close": {
      const s = d.shifts.find((x) => x.id === ev.shiftId);
      if (!s || s.status !== "ABIERTO") return;
      s.status = "CERRADO";
      s.closing = ev.closing;
      const diff = ev.closing.countedCash - ev.closing.expectedCash;
      audit(
        "CIERRE_CAJA",
        `Corte Z · diferencia en efectivo $${diff.toFixed(2)}${ev.closing.note ? ` · ${ev.closing.note}` : ""}`,
      );
      return;
    }
    case "inv/waste": {
      const ing = d.ingredients.find((i) => i.id === ev.ingredientId);
      if (!ing) return;
      consumeFifo(ing, ev.qty);
      d.waste.unshift({
        id: ev.id,
        ingredientId: ev.ingredientId,
        qty: ev.qty,
        reason: ev.reason,
        note: ev.note,
        at: ev.at,
        by: ev.by,
      });
      return;
    }
    case "inv/receive": {
      const ing = d.ingredients.find((i) => i.id === ev.ingredientId);
      if (ing) ing.lots.push({ id: ev.id, qty: ev.qty * ing.factor, expires: ev.expires });
      return;
    }
    case "po/create": {
      d.purchaseOrders.unshift({
        id: ev.id,
        supplier: ev.supplier,
        lines: ev.lines,
        status: "BORRADOR",
        at: ev.at,
      });
      return;
    }
    case "po/send": {
      const po = d.purchaseOrders.find((p) => p.id === ev.poId);
      if (po) po.status = "ENVIADA";
      return;
    }
    case "po/discard": {
      d.purchaseOrders = d.purchaseOrders.filter((p) => p.id !== ev.poId);
      return;
    }
    case "notice/readAll": {
      for (const n of d.notices) if (n.to === ev.staffId) n.read = true;
      return;
    }
    case "audit/log": {
      audit(ev.kind, ev.detail);
      return;
    }
  }
}

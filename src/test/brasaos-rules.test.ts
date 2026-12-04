import { produce } from "immer";
import { describe, expect, it } from "vitest";
import { canAccess, homeFor } from "@/features/auth/roles";
import { changeDue, consumeFifo, expectedCash, slaLevel, splitEqual, stockOf } from "@/features/core/logic";
import { applyEvent } from "@/features/core/reducer";
import { createSeed, makeItem } from "@/features/core/seed";
import type { DomainEvent, EventBody, Ingredient } from "@/features/core/types";

let n = 0;
const ev = (body: EventBody): DomainEvent => ({ ...body, id: `t${++n}`, at: 1_000_000 + n, by: "u-mes1" });

describe("cierre de caja", () => {
  it("efectivo esperado = fondo inicial + ventas efectivo − salidas de caja chica − devoluciones", () => {
    expect(expectedCash({ openingFloat: 2000, cashSales: 3450.5, salidas: 180, devoluciones: 120.25 })).toBe(5150.25);
  });
  it("calcula el cambio al centavo y nunca negativo", () => {
    expect(changeDue(500, 345.5)).toBe(154.5);
    expect(changeDue(300, 345.5)).toBe(0);
  });
});

describe("división de cuenta", () => {
  it("las partes iguales suman exactamente el total", () => {
    const parts = splitEqual(1000, 3);
    expect(parts).toEqual([333.34, 333.33, 333.33]);
    expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(1000, 2);
  });
});

describe("acceso por rol", () => {
  it("cada rol solo abre sus módulos", () => {
    expect(canAccess("COCINA", "/cocina")).toBe(true);
    expect(canAccess("COCINA", "/caja")).toBe(false);
    expect(canAccess("BARMAN", "/cocina")).toBe(false);
    expect(canAccess("MESERO", "/admin")).toBe(false);
    expect(canAccess("CAJERO", "/corte")).toBe(true);
    expect(canAccess("ADMIN", "/inventario")).toBe(true);
    expect(homeFor("HOSTESS")).toBe("/comedor");
  });
});

describe("inventario PEPS", () => {
  it("consume primero el lote que caduca antes", () => {
    const ing: Ingredient = {
      id: "x", name: "X", unit: "g", purchaseUnit: "kg", factor: 1000, min: 0, critical: 0, cost: 1,
      lots: [{ id: "nuevo", qty: 500, expires: "2027-02-01" }, { id: "viejo", qty: 300, expires: "2027-01-01" }],
    };
    consumeFifo(ing, 400);
    expect(ing.lots).toEqual([{ id: "nuevo", qty: 400, expires: "2027-02-01" }]);
  });
});

describe("comanda", () => {
  it("al enviar, las bebidas van a barra y solo el primer tiempo a cocina; el stock baja", () => {
    const seed = createSeed(2_000_000_000);
    const before = stockOf(seed.ingredients.find((i) => i.id === "i-ribeye")!);
    const menu = (id: string) => seed.menu.find((m) => m.id === id)!;
    const seat = ev({ type: "table/seat", tableId: "t3", guests: 2, waiterId: "u-mes1" });
    const next = produce(seed, (d) => {
      applyEvent(d, seat);
      for (const [id, item] of [["a", "m-guac"], ["b", "m-ribeye"], ["c", "m-margarita"]] as const)
        applyEvent(d, ev({ type: "order/addItem", orderId: seat.id, item: makeItem(menu(item), id, 1) }));
      applyEvent(d, ev({ type: "order/send", orderId: seat.id }));
    });
    const items = next.orders.find((o) => o.id === seat.id)!.items;
    expect(items.map((i) => [i.station, i.status])).toEqual([
      ["COCINA", "EN_PREPARACION"],
      ["COCINA", "RETENIDO"],
      ["BARRA", "EN_PREPARACION"],
    ]);
    expect(next.tables.find((t) => t.id === "t3")!.status).toBe("ESPERANDO_ORDEN");
    expect(stockOf(next.ingredients.find((i) => i.id === "i-ribeye")!)).toBe(before);

    const fired = produce(next, (d) => applyEvent(d, ev({ type: "order/fireNext", orderId: seat.id })));
    expect(stockOf(fired.ingredients.find((i) => i.id === "i-ribeye")!)).toBe(before - 400);
  });
});

describe("semáforo de cocina", () => {
  it("verde en tiempo, amarillo en atención, rojo retrasado", () => {
    expect(slaLevel(5 * 60000, "COCINA")).toBe("EN_TIEMPO");
    expect(slaLevel(12 * 60000, "COCINA")).toBe("ATENCION");
    expect(slaLevel(20 * 60000, "COCINA")).toBe("RETRASADO");
  });
});

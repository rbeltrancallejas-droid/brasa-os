import { produce } from "immer";
import { applyEvent } from "./reducer";
import type {
  DiningTable,
  Domain,
  DomainEvent,
  EventBody,
  Ingredient,
  MenuItem,
  OrderItem,
  Staff,
  Zone,
} from "./types";

// Example staff. PINs and passwords here are demo values, not real credentials.
export const STAFF: Staff[] = [
  { id: "u-admin", name: "Daniela Ríos", role: "ADMIN", pin: "1111", email: "admin@brasaos.mx", password: "brasa123" },
  { id: "u-caja", name: "Marco Peña", role: "CAJERO", pin: "2222", email: null, password: null },
  { id: "u-mes1", name: "Lucía Hernández", role: "MESERO", pin: "3333", email: null, password: null },
  { id: "u-mes2", name: "Diego Salas", role: "MESERO", pin: "3334", email: null, password: null },
  { id: "u-coc", name: "Tomás Vera", role: "COCINA", pin: "4444", email: null, password: null },
  { id: "u-bar", name: "Iván Luna", role: "BARMAN", pin: "5555", email: null, password: null },
  { id: "u-host", name: "Paola Cruz", role: "HOSTESS", pin: "6666", email: null, password: null },
  { id: "u-inv", name: "Sofía Mendoza", role: "INVENTARIO", pin: "7777", email: "almacen@brasaos.mx", password: "brasa123" },
];

const tbl = (id: string, name: string, zone: Zone, seats: number): DiningTable => ({
  id, name, zone, seats, status: "LIBRE", waiterId: null, guests: 0, seatedAt: null,
  orderId: null, mergedInto: null, reservation: null,
});

const TABLES: DiningTable[] = [
  tbl("t1", "Mesa 1", "Salón", 2), tbl("t2", "Mesa 2", "Salón", 4), tbl("t3", "Mesa 3", "Salón", 4),
  tbl("t4", "Mesa 4", "Salón", 6), tbl("t5", "Mesa 5", "Salón", 2), tbl("t6", "Mesa 6", "Salón", 4),
  tbl("t7", "Terraza 1", "Terraza", 4), tbl("t8", "Terraza 2", "Terraza", 4), tbl("t9", "Terraza 3", "Terraza", 6),
  tbl("t10", "Barra 1", "Barra", 2), tbl("t11", "Barra 2", "Barra", 2),
  tbl("t12", "VIP 1", "VIP", 8), tbl("t13", "VIP 2", "VIP", 10),
];

const ing = (
  id: string, name: string, unit: string, purchaseUnit: string, factor: number,
  stock: number, min: number, critical: number, purchaseCost: number, expires: string,
): Ingredient => ({
  id, name, unit, purchaseUnit, factor, min, critical, cost: purchaseCost / factor,
  lots: [
    { id: `${id}-l1`, qty: Math.round(stock * 0.4), expires },
    { id: `${id}-l2`, qty: Math.round(stock * 0.6), expires: expires.replace(/-(\d\d)$/, "-28") },
  ],
});

const INGREDIENTS: Ingredient[] = [
  ing("i-ribeye", "Rib eye", "g", "kg", 1000, 6400, 4000, 2000, 520, "2026-12-06"),
  ing("i-arrachera", "Arrachera", "g", "kg", 1000, 5200, 3000, 1500, 340, "2026-12-07"),
  ing("i-picana", "Picaña", "g", "kg", 1000, 1700, 3000, 1800, 410, "2026-12-05"),
  ing("i-pollo", "Pollo", "g", "kg", 1000, 9000, 4000, 2000, 95, "2026-12-04"),
  ing("i-salmon", "Salmón", "g", "kg", 1000, 2600, 2000, 1000, 480, "2026-12-03"),
  ing("i-molida", "Carne molida", "g", "kg", 1000, 4000, 2000, 1000, 180, "2026-12-05"),
  ing("i-aguacate", "Aguacate", "g", "kg", 1000, 3600, 4000, 1500, 85, "2026-12-04"),
  ing("i-queso", "Queso Oaxaca", "g", "kg", 1000, 3000, 1500, 700, 160, "2026-12-12"),
  ing("i-chorizo", "Chorizo", "g", "kg", 1000, 2200, 1000, 500, 140, "2026-12-10"),
  ing("i-totopos", "Totopos", "g", "kg", 1000, 5000, 2000, 1000, 60, "2026-12-20"),
  ing("i-pan", "Pan de hamburguesa", "pz", "bolsa", 8, 40, 16, 8, 64, "2026-12-05"),
  ing("i-tequila", "Tequila blanco", "ml", "botella", 750, 4500, 1500, 750, 420, "2027-06-01"),
  ing("i-mezcal", "Mezcal espadín", "ml", "botella", 750, 900, 1500, 750, 560, "2027-06-01"),
  ing("i-licor43", "Licor 43", "ml", "botella", 700, 2100, 700, 350, 610, "2027-06-01"),
  ing("i-limon", "Limón", "g", "kg", 1000, 6000, 3000, 1500, 38, "2026-12-08"),
  ing("i-cerveza", "Cerveza artesanal", "pz", "caja", 24, 72, 48, 24, 720, "2027-03-01"),
  ing("i-vino", "Vino tinto de la casa", "ml", "botella", 750, 6000, 3000, 1500, 290, "2028-01-01"),
  ing("i-cafe", "Café en grano", "g", "kg", 1000, 2400, 1000, 500, 380, "2027-02-01"),
  ing("i-agua", "Agua mineral", "pz", "caja", 24, 96, 48, 24, 240, "2027-08-01"),
  ing("i-cajeta", "Cajeta", "g", "kg", 1000, 1800, 800, 400, 150, "2027-01-15"),
  ing("i-chocolate", "Chocolate amargo", "g", "kg", 1000, 2200, 1000, 500, 260, "2027-04-01"),
];

const food = (
  id: string, name: string, category: string, price: number, course: 1 | 2 | 3,
  recipe: [string, number][], opts: Partial<Pick<MenuItem, "doneness" | "removable" | "extras">> = {},
): MenuItem => ({
  id, name, category, price, station: "COCINA", course,
  doneness: opts.doneness ?? false, removable: opts.removable ?? [], extras: opts.extras ?? [],
  recipe: recipe.map(([ingredientId, qty]) => ({ ingredientId, qty })), spec: null,
});
const drink = (
  id: string, name: string, category: string, price: number, recipe: [string, number][],
  spec: MenuItem["spec"] = null,
): MenuItem => ({
  id, name, category, price, station: "BARRA", course: 0, doneness: false, removable: [], extras: [],
  recipe: recipe.map(([ingredientId, qty]) => ({ ingredientId, qty })), spec,
});

const MENU: MenuItem[] = [
  food("m-guac", "Guacamole con totopos", "Entradas", 145, 1, [["i-aguacate", 250], ["i-totopos", 120], ["i-limon", 30]], { removable: ["cilantro", "cebolla", "chile"] }),
  food("m-fundido", "Queso fundido con chorizo", "Entradas", 165, 1, [["i-queso", 200], ["i-chorizo", 80]], { removable: ["chorizo"] }),
  food("m-empanadas", "Empanadas de rib eye", "Entradas", 155, 1, [["i-ribeye", 120], ["i-queso", 60]]),
  food("m-ribeye", "Rib eye 400 g", "Fuertes", 620, 2, [["i-ribeye", 400]], { doneness: true, extras: [{ name: "Guacamole", price: 45 }, { name: "Queso fundido", price: 55 }] }),
  food("m-arrachera", "Arrachera 300 g", "Fuertes", 420, 2, [["i-arrachera", 300]], { doneness: true, extras: [{ name: "Guacamole", price: 45 }] }),
  food("m-picana", "Picaña a la brasa", "Fuertes", 480, 2, [["i-picana", 350]], { doneness: true }),
  food("m-pollo", "Pollo al carbón", "Fuertes", 285, 2, [["i-pollo", 450], ["i-limon", 20]]),
  food("m-salmon", "Salmón a la leña", "Fuertes", 395, 2, [["i-salmon", 220], ["i-limon", 20]], { removable: ["mantequilla"] }),
  food("m-burger", "Hamburguesa Brasa", "Fuertes", 245, 2, [["i-molida", 180], ["i-pan", 1], ["i-queso", 40]], { doneness: true, removable: ["cebolla", "jitomate", "pepinillos"], extras: [{ name: "Tocino", price: 35 }, { name: "Doble carne", price: 80 }] }),
  food("m-flan", "Flan de cajeta", "Postres", 110, 3, [["i-cajeta", 80]]),
  food("m-pastel", "Pastel de chocolate", "Postres", 125, 3, [["i-chocolate", 90]]),
  food("m-churros", "Churros con cajeta", "Postres", 95, 3, [["i-cajeta", 50]]),
  drink("m-margarita", "Margarita clásica", "Coctelería", 165, [["i-tequila", 60], ["i-limon", 40]], { glass: "Copa margarita escarchada con sal", measures: ["60 ml tequila blanco", "30 ml triple sec", "30 ml jugo de limón", "Hielo, agitar 10 s"], garnish: "Rodaja de limón" }),
  drink("m-mezcalita", "Mezcalita de piña", "Coctelería", 175, [["i-mezcal", 60], ["i-limon", 20]], { glass: "Vaso old fashioned con chile tajín", measures: ["60 ml mezcal espadín", "90 ml jugo de piña", "15 ml jarabe natural", "Hielo, agitar"], garnish: "Triángulo de piña asada" }),
  drink("m-carajillo", "Carajillo", "Coctelería", 160, [["i-licor43", 60], ["i-cafe", 18]], { glass: "Vaso old fashioned", measures: ["60 ml Licor 43", "1 espresso doble", "Hielo, shakeado"], garnish: "3 granos de café" }),
  drink("m-cerveza", "Cerveza artesanal", "Cervezas y vinos", 95, [["i-cerveza", 1]]),
  drink("m-vino", "Copa de vino tinto", "Cervezas y vinos", 180, [["i-vino", 150]], { glass: "Copa bordeaux", measures: ["150 ml vino tinto de la casa"], garnish: "Sin garnitura" }),
  drink("m-limonada", "Limonada mineral", "Sin alcohol", 65, [["i-limon", 60], ["i-agua", 1]]),
  drink("m-agua", "Agua mineral", "Sin alcohol", 50, [["i-agua", 1]]),
  drink("m-cafe", "Café americano", "Cafetería", 55, [["i-cafe", 14]]),
];

export function makeItem(menu: MenuItem, id: string, seat: number, extra: Partial<OrderItem> = {}): OrderItem {
  return {
    id, menuItemId: menu.id, name: menu.name, price: menu.price, extrasTotal: 0, extras: [], qty: 1, seat,
    course: menu.course, station: menu.station, mods: [], allergy: null, status: "BORRADOR",
    firedAt: null, readyAt: null, ...extra,
  };
}

/** Builds the example restaurant by replaying a short service through the same reducer the app uses. */
export function createSeed(now: number): Domain {
  const base: Domain = {
    version: 0, staff: STAFF, tables: TABLES, menu: MENU, ingredients: INGREDIENTS,
    orders: [], shifts: [], waste: [], purchaseOrders: [], notices: [], audit: [],
  };
  const min = 60_000;
  let n = 0;
  const events: DomainEvent[] = [];
  const at = (minutesAgo: number, by: string, body: EventBody) => {
    n += 1;
    events.push({ ...body, id: `s${n}`, at: now - minutesAgo * min, by });
    return `s${n}`;
  };
  const m = (id: string) => MENU.find((x) => x.id === id)!;
  const add = (ago: number, orderId: string, menuId: string, seat: number, extra: Partial<OrderItem> = {}) =>
    at(ago, "u-mes1", { type: "order/addItem", orderId, item: makeItem(m(menuId), `si${n + 1}`, seat, extra) });
  const pay = (ago: number, orderId: string, total: number, method: "EFECTIVO" | "TARJETA", tip: number, shiftId: string, bumpAgo: number) => {
    at(bumpAgo + 7, "u-bar", { type: "station/bump", orderId, station: "BARRA" });
    at(bumpAgo, "u-coc", { type: "station/bump", orderId, station: "COCINA" });
    at(ago + 1, "u-mes1", { type: "order/deliver", orderId });
    at(ago, "u-caja", { type: "order/pay", orderId, payments: [{ method, amount: total }], tip, tipMethod: method, shiftId });
  };

  const shift = at(300, "u-caja", { type: "shift/open", cashierId: "u-caja", openingFloat: 2000 });

  // Earlier tables, already paid
  const a = at(200, "u-host", { type: "table/seat", tableId: "t2", guests: 2, waiterId: "u-mes1" });
  add(195, a, "m-guac", 1); add(195, a, "m-arrachera", 1, { mods: ["Término medio"] });
  add(195, a, "m-pollo", 2); add(195, a, "m-cerveza", 1); add(195, a, "m-limonada", 2);
  at(194, "u-mes1", { type: "order/send", orderId: a });
  at(186, "u-coc", { type: "station/bump", orderId: a, station: "COCINA" });
  at(180, "u-mes1", { type: "order/fireNext", orderId: a });
  pay(150, a, 1010, "EFECTIVO", 100, shift, 166);
  at(145, "u-mes1", { type: "table/status", tableId: "t2", status: "LIBRE" });

  const b = at(170, "u-host", { type: "table/seat", tableId: "t7", guests: 3, waiterId: "u-mes2" });
  add(168, b, "m-ribeye", 1, { mods: ["Tres cuartos"] }); add(168, b, "m-ribeye", 2, { mods: ["Término medio"] });
  add(168, b, "m-burger", 3); add(168, b, "m-margarita", 1); add(168, b, "m-margarita", 2); add(168, b, "m-vino", 3);
  at(167, "u-mes2", { type: "order/send", orderId: b });
  pay(110, b, 1995, "TARJETA", 300, shift, 151);
  at(105, "u-mes2", { type: "table/status", tableId: "t7", status: "LIBRE" });

  const c = at(120, "u-host", { type: "table/seat", tableId: "t5", guests: 2, waiterId: "u-mes1" });
  add(118, c, "m-salmon", 1); add(118, c, "m-picana", 2, { mods: ["Bien cocido"] }); add(118, c, "m-carajillo", 1); add(118, c, "m-carajillo", 2);
  at(117, "u-mes1", { type: "order/send", orderId: c });
  pay(70, c, 1195, "TARJETA", 180, shift, 103);

  at(60, "u-caja", { type: "shift/movement", shiftId: shift, kind: "SALIDA", amount: 180, note: "Hielo para barra" });

  // Live tables
  const d1 = at(42, "u-host", { type: "table/seat", tableId: "t4", guests: 4, waiterId: "u-mes1" });
  add(38, d1, "m-guac", 1); add(38, d1, "m-fundido", 2);
  add(38, d1, "m-ribeye", 1, { mods: ["Término medio"], extrasTotal: 45 });
  add(38, d1, "m-arrachera", 2, { mods: ["Tres cuartos"] });
  add(38, d1, "m-salmon", 3, { allergy: "Alergia a mariscos" });
  add(38, d1, "m-burger", 4, { mods: ["Bien cocido", "Sin cebolla"] });
  add(38, d1, "m-margarita", 1); add(38, d1, "m-cerveza", 2); add(38, d1, "m-cerveza", 4); add(38, d1, "m-limonada", 3);
  add(38, d1, "m-flan", 1); add(38, d1, "m-pastel", 3);
  at(37, "u-mes1", { type: "order/send", orderId: d1 });
  at(30, "u-coc", { type: "station/bump", orderId: d1, station: "COCINA" });
  at(33, "u-bar", { type: "station/bump", orderId: d1, station: "BARRA" });
  at(29, "u-mes1", { type: "order/deliver", orderId: d1 });
  at(19, "u-mes1", { type: "order/fireNext", orderId: d1 });

  const d2 = at(14, "u-host", { type: "table/seat", tableId: "t8", guests: 2, waiterId: "u-mes2" });
  add(12, d2, "m-empanadas", 1); add(12, d2, "m-guac", 2, { mods: ["Sin cilantro"] });
  add(12, d2, "m-picana", 1, { mods: ["Término medio"] }); add(12, d2, "m-pollo", 2);
  add(12, d2, "m-mezcalita", 1); add(12, d2, "m-vino", 2);
  at(11, "u-mes2", { type: "order/send", orderId: d2 });

  const d3 = at(6, "u-host", { type: "table/seat", tableId: "t12", guests: 6, waiterId: "u-mes1" });
  add(4, d3, "m-margarita", 1); add(4, d3, "m-margarita", 2); add(4, d3, "m-carajillo", 3);
  add(4, d3, "m-cerveza", 4); add(4, d3, "m-cerveza", 5); add(4, d3, "m-agua", 6);
  at(3, "u-mes1", { type: "order/send", orderId: d3 });

  const d4 = at(75, "u-host", { type: "table/seat", tableId: "t1", guests: 2, waiterId: "u-mes2" });
  add(72, d4, "m-burger", 1); add(72, d4, "m-pollo", 2); add(72, d4, "m-cerveza", 1); add(72, d4, "m-agua", 2);
  at(71, "u-mes2", { type: "order/send", orderId: d4 });
  at(58, "u-coc", { type: "station/bump", orderId: d4, station: "COCINA" });
  at(68, "u-bar", { type: "station/bump", orderId: d4, station: "BARRA" });
  at(57, "u-mes2", { type: "order/deliver", orderId: d4 });
  at(8, "u-mes2", { type: "order/requestBill", orderId: d4 });

  at(5, "u-host", { type: "table/reserve", tableId: "t13", name: "Familia Ortega", time: "21:00" });
  at(90, "u-inv", { type: "inv/waste", ingredientId: "i-aguacate", qty: 400, reason: "CADUCIDAD", note: "Lote maduro de más" });
  at(20, "u-inv", { type: "po/create", supplier: "Carnes del Norte", lines: [{ ingredientId: "i-picana", qty: 6 }] });

  return produce(base, (draft) => {
    for (const ev of events) applyEvent(draft, ev);
    for (const notice of draft.notices) notice.read = notice.at < now - 10 * min;
  });
}

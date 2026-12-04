import type { Role } from "@/features/auth/roles";

export type Station = "COCINA" | "BARRA";
export type Zone = "Salón" | "Terraza" | "Barra" | "VIP";
export type TableStatus =
  | "LIBRE"
  | "OCUPADA"
  | "ESPERANDO_ORDEN"
  | "COMIENDO"
  | "ESPERANDO_CUENTA"
  | "POR_LIMPIAR"
  | "RESERVADA";
export type ItemStatus = "BORRADOR" | "RETENIDO" | "EN_PREPARACION" | "HECHO" | "LISTO" | "ENTREGADO";
export type PayMethod = "EFECTIVO" | "TARJETA" | "TRANSFERENCIA";
export type MovementKind = "ENTRADA" | "SALIDA" | "DEVOLUCION";
export type WasteReason = "DESPERDICIO" | "ROTURA" | "CADUCIDAD";

export interface Staff {
  id: string;
  name: string;
  role: Role;
  pin: string;
  email: string | null;
  password: string | null;
}

export interface DiningTable {
  id: string;
  name: string;
  zone: Zone;
  seats: number;
  status: TableStatus;
  waiterId: string | null;
  guests: number;
  seatedAt: number | null;
  orderId: string | null;
  mergedInto: string | null;
  reservation: { name: string; time: string } | null;
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  station: Station;
  /** 0 = bebidas (salen al momento), 1 entradas, 2 fuertes, 3 postres */
  course: 0 | 1 | 2 | 3;
  doneness: boolean;
  removable: string[];
  extras: { name: string; price: number }[];
  recipe: { ingredientId: string; qty: number }[];
  spec: { glass: string; measures: string[]; garnish: string } | null;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  extrasTotal: number;
  extras: { name: string; price: number }[];
  qty: number;
  seat: number;
  course: 0 | 1 | 2 | 3;
  station: Station;
  mods: string[];
  allergy: string | null;
  status: ItemStatus;
  firedAt: number | null;
  readyAt: number | null;
}

export interface Payment {
  method: PayMethod;
  amount: number;
}

export interface Order {
  id: string;
  tableId: string | null;
  label: string;
  waiterId: string;
  guests: number;
  items: OrderItem[];
  status: "ABIERTA" | "PAGADA" | "ANULADA";
  openedAt: number;
  closedAt: number | null;
  discountPct: number;
  payments: Payment[];
  tip: number;
  tipMethod: PayMethod | null;
  shiftId: string | null;
}

export interface Lot {
  id: string;
  qty: number;
  expires: string;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  purchaseUnit: string;
  /** consumption units per purchase unit */
  factor: number;
  min: number;
  critical: number;
  /** cost per consumption unit */
  cost: number;
  lots: Lot[];
}

export interface CashMovement {
  id: string;
  kind: MovementKind;
  amount: number;
  note: string;
  at: number;
}

export interface ShiftClosing {
  at: number;
  countedCash: number;
  countedCard: number;
  countedTransfer: number;
  expectedCash: number;
  expectedCard: number;
  expectedTransfer: number;
  note: string;
  tips: number;
}

export interface CashShift {
  id: string;
  cashierId: string;
  openedAt: number;
  openingFloat: number;
  movements: CashMovement[];
  status: "ABIERTO" | "CERRADO";
  closing: ShiftClosing | null;
}

export interface Waste {
  id: string;
  ingredientId: string;
  qty: number;
  reason: WasteReason;
  note: string;
  at: number;
  by: string;
}

export interface PurchaseOrder {
  id: string;
  supplier: string;
  lines: { ingredientId: string; qty: number }[];
  status: "BORRADOR" | "ENVIADA";
  at: number;
}

export interface Notice {
  id: string;
  to: string;
  text: string;
  at: number;
  read: boolean;
}

export interface AuditEntry {
  id: string;
  at: number;
  by: string;
  kind: "DESCUENTO" | "ANULACION" | "CIERRE_CAJA" | "SESION" | "CAJA";
  detail: string;
}

export interface Domain {
  version: number;
  staff: Staff[];
  tables: DiningTable[];
  menu: MenuItem[];
  ingredients: Ingredient[];
  orders: Order[];
  shifts: CashShift[];
  waste: Waste[];
  purchaseOrders: PurchaseOrder[];
  notices: Notice[];
  audit: AuditEntry[];
}

export type EventBody =
  | { type: "table/seat"; tableId: string; guests: number; waiterId: string }
  | { type: "table/status"; tableId: string; status: TableStatus }
  | { type: "table/waiter"; tableId: string; waiterId: string }
  | { type: "table/merge"; tableId: string; intoId: string }
  | { type: "table/unmerge"; tableId: string }
  | { type: "table/reserve"; tableId: string; name: string; time: string }
  | { type: "table/transferAll"; fromWaiterId: string; toWaiterId: string }
  | { type: "tab/open"; name: string; staffId: string }
  | { type: "order/addItem"; orderId: string; item: OrderItem }
  | { type: "order/removeItem"; orderId: string; itemId: string }
  | { type: "order/send"; orderId: string }
  | { type: "order/fireNext"; orderId: string }
  | { type: "item/done"; orderId: string; itemId: string }
  | { type: "station/bump"; orderId: string; station: Station }
  | { type: "order/deliver"; orderId: string }
  | { type: "order/requestBill"; orderId: string }
  | {
      type: "order/discount";
      orderId: string;
      pct: number;
      reason: string;
      authorizedBy: string;
      authorizationToken?: string | null;
    }
  | {
      type: "order/pay";
      orderId: string;
      payments: Payment[];
      tip: number;
      tipMethod: PayMethod | null;
      shiftId: string;
    }
  | {
      type: "order/void";
      orderId: string;
      reason: string;
      authorizedBy: string;
      authorizationToken?: string | null;
    }
  | { type: "shift/open"; cashierId: string; openingFloat: number }
  | { type: "shift/movement"; shiftId: string; kind: MovementKind; amount: number; note: string }
  | { type: "shift/close"; shiftId: string; closing: ShiftClosing }
  | { type: "inv/waste"; ingredientId: string; qty: number; reason: WasteReason; note: string }
  | { type: "inv/receive"; ingredientId: string; qty: number; expires: string }
  | { type: "po/create"; supplier: string; lines: { ingredientId: string; qty: number }[] }
  | { type: "po/send"; poId: string }
  | { type: "po/discard"; poId: string }
  | { type: "notice/readAll"; staffId: string }
  | { type: "audit/log"; kind: AuditEntry["kind"]; detail: string };

export type DomainEvent = EventBody & { id: string; at: number; by: string };

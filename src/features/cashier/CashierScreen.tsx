import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, Ban, Banknote, CreditCard, FileText, Landmark, Percent, Search, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminPinDialog } from "@/features/auth/AdminPinDialog";
import { useStaff } from "@/features/auth/session";
import { changeDue, lineTotal, orderTotals, round2, shiftSummary } from "@/features/core/logic";
import { dispatch, staffName, useDomain } from "@/features/core/store";
import type { CashShift, MovementKind, Order, PayMethod } from "@/features/core/types";
import { cn } from "@/lib/utils";
import { clock, money } from "@/shared/format";
import { Receipt, Row, Rule } from "./Receipt";

const METHODS: { id: PayMethod; label: string; icon: typeof Banknote }[] = [
  { id: "EFECTIVO", label: "Efectivo", icon: Banknote },
  { id: "TARJETA", label: "Tarjeta", icon: CreditCard },
  { id: "TRANSFERENCIA", label: "Transferencia", icon: Landmark },
];
const num = (v: string) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) && n > 0 ? round2(n) : 0;
};

export function CashierScreen() {
  const me = useStaff();
  const shift = useDomain((d) => d.shifts.find((s) => s.status === "ABIERTO"));
  const orders = useDomain((d) => d.orders);
  const tables = useDomain((d) => d.tables);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [ticket, setTicket] = useState<Order | null>(null);
  const [moving, setMoving] = useState(false);
  const [report, setReport] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const payRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "F1") { e.preventDefault(); searchRef.current?.focus(); }
      else if (e.key === "F2") { e.preventDefault(); payRef.current?.click(); }
      else if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!shift) return <OpenShift cashierId={me.id} />;

  const open = orders
    .filter((o) => o.status === "ABIERTA" && orderTotals(o).subtotal > 0)
    .filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()));
  const waiting = (o: Order) => tables.find((t) => t.id === o.tableId)?.status === "ESPERANDO_CUENTA";
  open.sort((a, b) => Number(waiting(b)) - Number(waiting(a)));
  const selected = orders.find((o) => o.id === selectedId && o.status === "ABIERTA") ?? null;
  const paid = orders.filter((o) => o.shiftId === shift.id && o.status === "PAGADA").slice(-5).reverse();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Caja</h1>
          <p className="text-sm text-muted-foreground">
            Turno abierto a las <span className="num">{clock(shift.openedAt)}</span> · fondo <span className="num">{money(shift.openingFloat)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-12" onClick={() => setMoving(true)}><ArrowLeftRight /> Entrada / salida</Button>
          <Button variant="outline" className="h-12" onClick={() => setReport(true)}><FileText /> Corte X</Button>
          <Button asChild className="h-12 font-semibold"><Link to="/corte">Cierre de caja</Link></Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <section aria-label="Cuentas abiertas" className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar cuenta (F1)" aria-label="Buscar cuenta" className="h-12 pl-10 text-base" />
          </div>
          <ul className="space-y-2">
            {open.map((o) => (
              <li key={o.id}>
                <button type="button" aria-pressed={selectedId === o.id} onClick={() => setSelectedId(o.id)} className={cn("flex min-h-16 w-full items-center justify-between gap-3 rounded-xl border-2 bg-card px-4 py-3 text-left transition-colors hover:border-primary", selectedId === o.id ? "border-primary" : "border-border")}>
                  <span className="min-w-0">
                    <span className="block truncate font-display font-bold">{o.label}</span>
                    <span className={cn("text-xs", waiting(o) ? "font-semibold text-crimson" : "text-muted-foreground")}>
                      {waiting(o) ? "Esperando cuenta" : `Abierta ${clock(o.openedAt)}`}
                    </span>
                  </span>
                  <span className="num shrink-0 text-lg font-bold">{money(orderTotals(o).total)}</span>
                </button>
              </li>
            ))}
            {open.length === 0 && <li className="rounded-xl border border-dashed py-10 text-center text-sm text-muted-foreground">No hay cuentas por cobrar.</li>}
          </ul>
          {paid.length > 0 && (
            <div>
              <p className="mt-5 mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Últimas cobradas</p>
              <ul className="space-y-1">
                {paid.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{o.label} · <span className="num">{money(orderTotals(o).total)}</span></span>
                    <Button variant="ghost" className="h-10" onClick={() => setTicket(o)}>Ticket</Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {selected ? (
          <Checkout key={selected.id} order={selected} shift={shift} payRef={payRef} onPaid={(o) => { setSelectedId(null); setTicket(o); }} onCancel={() => setSelectedId(null)} />
        ) : (
          <div className="hidden items-center justify-center rounded-xl border border-dashed p-10 text-center text-muted-foreground lg:flex">
            Elige una cuenta para cobrarla. F1 busca, F2 cobra, ESC cancela.
          </div>
        )}
      </div>

      <MovementDialog open={moving} onOpenChange={setMoving} shiftId={shift.id} />
      <Dialog open={report} onOpenChange={setReport}>
        <DialogContent className="max-h-[90vh] max-w-sm overflow-auto">
          <DialogHeader>
            <DialogTitle>Corte X</DialogTitle>
            <DialogDescription>Informe parcial. No cierra el turno ni reinicia los acumulados.</DialogDescription>
          </DialogHeader>
          <ShiftReport shift={shift} title="Corte X · parcial" />
        </DialogContent>
      </Dialog>
      <Dialog open={ticket !== null} onOpenChange={(o) => !o && setTicket(null)}>
        <DialogContent className="max-h-[90vh] max-w-sm overflow-auto">
          <DialogHeader>
            <DialogTitle>Ticket</DialogTitle>
            <DialogDescription>Cuenta cobrada.</DialogDescription>
          </DialogHeader>
          {ticket && <OrderTicket order={ticket} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OpenShift({ cashierId }: { cashierId: string }) {
  const [mode, setMode] = useState<"fijo" | "variable">("fijo");
  const [amount, setAmount] = useState("2000");
  const value = mode === "fijo" ? 2000 : num(amount);
  return (
    <div className="mx-auto max-w-md space-y-5 rounded-2xl border bg-card p-6">
      <div>
        <h1 className="text-2xl font-bold">Abrir turno de caja</h1>
        <p className="text-sm text-muted-foreground">Cuenta el fondo inicial antes de empezar a cobrar.</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(["fijo", "variable"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={cn("touch rounded-lg border text-sm font-semibold", mode === m ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>
            {m === "fijo" ? "Fondo fijo $2,000" : "Fondo variable"}
          </button>
        ))}
      </div>
      {mode === "variable" && (
        <div className="space-y-2">
          <Label htmlFor="float">Fondo inicial</Label>
          <Input id="float" inputMode="decimal" className="num h-12 text-lg" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
      )}
      <Button className="h-12 w-full text-base font-semibold" disabled={value <= 0} onClick={() => dispatch({ type: "shift/open", cashierId, openingFloat: value })}>
        Abrir turno con <span className="num">{money(value)}</span>
      </Button>
    </div>
  );
}

function Checkout({ order, shift, payRef, onPaid, onCancel }: { order: Order; shift: CashShift; payRef: RefObject<HTMLButtonElement | null>; onPaid: (o: Order) => void; onCancel: () => void }) {
  const totals = orderTotals(order);
  const [amounts, setAmounts] = useState<Record<PayMethod, string>>({ EFECTIVO: "", TARJETA: "", TRANSFERENCIA: "" });
  const [tip, setTip] = useState("");
  const [tipMethod, setTipMethod] = useState<PayMethod>("TARJETA");
  const [received, setReceived] = useState("");
  const [discounting, setDiscounting] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const paid = round2(METHODS.reduce((s, m) => s + num(amounts[m.id]), 0));
  const remaining = round2(totals.total - paid);
  const tipValue = num(tip);
  const cashOwed = round2(num(amounts.EFECTIVO) + (tipMethod === "EFECTIVO" ? tipValue : 0));
  const canPay = totals.subtotal > 0 && Math.abs(remaining) < 0.005;
  const all = (m: PayMethod) => setAmounts({ EFECTIVO: "", TARJETA: "", TRANSFERENCIA: "", [m]: String(totals.total) });

  const pay = () => {
    const payments = METHODS.map((m) => ({ method: m.id, amount: num(amounts[m.id]) })).filter((p) => p.amount > 0);
    dispatch({ type: "order/pay", orderId: order.id, payments, tip: tipValue, tipMethod: tipValue > 0 ? tipMethod : null, shiftId: shift.id });
    toast.success(`${order.label} cobrada`);
    onPaid({ ...order, status: "PAGADA", payments, tip: tipValue, tipMethod: tipValue > 0 ? tipMethod : null, items: order.items.filter((i) => i.status !== "BORRADOR") });
  };

  return (
    <section aria-label={`Cobro de ${order.label}`} className="space-y-4 rounded-xl border bg-card p-4 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{order.label}</h2>
          <p className="text-sm text-muted-foreground"><span className="num">{order.guests}</span> comensales</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="h-12" onClick={() => setDiscounting(true)}><Percent /> Descuento o cortesía</Button>
          <button type="button" className="danger-zone touch inline-flex items-center gap-2 rounded-md px-3 text-sm font-semibold" onClick={() => setVoiding(true)}>
            <Ban className="size-4" /> Anular cuenta
          </button>
        </div>
      </div>

      <ul className="max-h-48 divide-y overflow-auto rounded-lg border text-sm">
        {order.items.filter((i) => i.status !== "BORRADOR").map((i) => (
          <li key={i.id} className="flex justify-between gap-3 px-3 py-2">
            <span className="min-w-0 truncate"><span className="num">{i.qty}×</span> {i.name}</span>
            <span className="num">{money(lineTotal(i))}</span>
          </li>
        ))}
      </ul>

      <div className="space-y-1 text-sm">
        <p className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="num">{money(totals.subtotal)}</span></p>
        {order.discountPct > 0 && <p className="flex justify-between"><span className="text-muted-foreground">Descuento {order.discountPct}%</span><span className="num">−{money(totals.discount)}</span></p>}
        <p className="flex items-baseline justify-between pt-1"><span className="font-display text-base font-bold">Total a cobrar</span><span className="num text-3xl font-bold">{money(totals.total)}</span></p>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Forma de pago</legend>
        {METHODS.map((m) => (
          <div key={m.id} className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-2">
            <Button variant="outline" className="h-12 justify-start" onClick={() => all(m.id)}><m.icon /> Todo en {m.label.toLowerCase()}</Button>
            <Input inputMode="decimal" aria-label={`Monto en ${m.label.toLowerCase()}`} placeholder="0.00" className="num h-12 text-right text-base" value={amounts[m.id]} onChange={(e) => setAmounts((a) => ({ ...a, [m.id]: e.target.value }))} />
          </div>
        ))}
        <p className={cn("flex justify-between rounded-lg px-3 py-2 text-sm font-semibold", canPay ? "bg-success/15" : "bg-warning/25")}>
          <span>{remaining > 0 ? "Falta por cubrir" : remaining < 0 ? "Sobra en los pagos" : "Pagos completos"}</span>
          <span className="num">{money(Math.abs(remaining))}</span>
        </p>
      </fieldset>

      <fieldset className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8.5rem]">
        <legend className="mb-2 text-sm font-semibold">Propina</legend>
        <div className="flex flex-wrap gap-2">
          {[10, 15, 20].map((p) => (
            <button key={p} type="button" className="touch num rounded-lg border bg-card px-3 text-sm font-semibold hover:bg-accent" onClick={() => setTip(String(round2((totals.total * p) / 100)))}>{p}%</button>
          ))}
          {METHODS.map((m) => (
            <button key={m.id} type="button" aria-pressed={tipMethod === m.id} aria-label={`Propina en ${m.label.toLowerCase()}`} onClick={() => setTipMethod(m.id)} className={cn("touch inline-flex items-center justify-center rounded-lg border", tipMethod === m.id ? "border-foreground bg-foreground text-background" : "bg-card")}>
              <m.icon className="size-5" />
            </button>
          ))}
        </div>
        <Input inputMode="decimal" aria-label="Monto de propina" placeholder="0.00" className="num h-12 text-right text-base" value={tip} onChange={(e) => setTip(e.target.value)} />
      </fieldset>

      {cashOwed > 0 && (
        <div className="grid grid-cols-[minmax(0,1fr)_8.5rem] items-center gap-2 rounded-lg border bg-muted/50 p-3">
          <div>
            <Label htmlFor="received">Efectivo recibido</Label>
            <p className="text-sm">Cambio: <span className="num text-lg font-bold">{money(changeDue(num(received), cashOwed))}</span></p>
          </div>
          <Input id="received" inputMode="decimal" placeholder={String(cashOwed)} className="num h-12 bg-card text-right text-base" value={received} onChange={(e) => setReceived(e.target.value)} />
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)]">
        <Button variant="outline" className="h-14" onClick={onCancel}>Cancelar (ESC)</Button>
        <Button ref={payRef} className="h-14 text-lg font-bold" disabled={!canPay} onClick={pay}>Cobrar (F2)</Button>
      </div>

      <DiscountDialog open={discounting} onOpenChange={setDiscounting} order={order} />
      <VoidDialog open={voiding} onOpenChange={setVoiding} order={order} onDone={onCancel} />
    </section>
  );
}

function DiscountDialog({ open, onOpenChange, order }: { open: boolean; onOpenChange: (o: boolean) => void; order: Order }) {
  const [pct, setPct] = useState(10);
  const [reason, setReason] = useState("");
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Descuento o cortesía</DialogTitle>
            <DialogDescription>Queda registrado en auditoría con quién lo autorizó.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-4 gap-2">
            {[10, 15, 50, 100].map((p) => (
              <button key={p} type="button" aria-pressed={pct === p} onClick={() => setPct(p)} className={cn("touch num rounded-lg border text-sm font-semibold", pct === p ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>
                {p === 100 ? "Cortesía" : `${p}%`}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor="disc-reason">Motivo</Label>
            <Input id="disc-reason" className="h-12" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <Button className="h-12 font-semibold" disabled={!reason.trim()} onClick={() => { onOpenChange(false); setAsking(true); }}>Pedir autorización</Button>
        </DialogContent>
      </Dialog>
      <AdminPinDialog open={asking} onOpenChange={setAsking} title="Autorizar descuento" onAuthorized={(admin, authorizationToken) => { dispatch({ type: "order/discount", orderId: order.id, pct, reason: reason.trim(), authorizedBy: admin, authorizationToken }); toast.success("Descuento aplicado"); }} />
    </>
  );
}

function VoidDialog({ open, onOpenChange, order, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; order: Order; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [asking, setAsking] = useState(false);
  return (
    <>
      <AlertDialog open={open} onOpenChange={onOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-danger"><Trash2 className="size-5" /> Anular la cuenta de {order.label}</AlertDialogTitle>
            <AlertDialogDescription>La cuenta se cancela sin cobro y la mesa queda por limpiar. No se puede deshacer.</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="void-reason">Motivo de la anulación</Label>
            <Input id="void-reason" className="h-12" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-12">No anular</AlertDialogCancel>
            <AlertDialogAction className="danger-zone h-12 hover:bg-danger-surface" disabled={!reason.trim()} onClick={() => setAsking(true)}>Sí, anular</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AdminPinDialog open={asking} onOpenChange={setAsking} title="Autorizar anulación" onAuthorized={(admin, authorizationToken) => { dispatch({ type: "order/void", orderId: order.id, reason: reason.trim(), authorizedBy: admin, authorizationToken }); toast("Cuenta anulada"); onDone(); }} />
    </>
  );
}

function MovementDialog({ open, onOpenChange, shiftId }: { open: boolean; onOpenChange: (o: boolean) => void; shiftId: string }) {
  const [kind, setKind] = useState<MovementKind>("SALIDA");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const labels: Record<MovementKind, string> = { SALIDA: "Salida", ENTRADA: "Entrada", DEVOLUCION: "Devolución" };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Movimiento de efectivo</DialogTitle>
          <DialogDescription>Caja chica: entradas, salidas y devoluciones del turno.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(labels) as MovementKind[]).map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={cn("touch rounded-lg border text-sm font-semibold", kind === k ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{labels[k]}</button>
          ))}
        </div>
        <div className="space-y-2">
          <Label htmlFor="mov-amount">Monto</Label>
          <Input id="mov-amount" inputMode="decimal" className="num h-12 text-lg" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mov-note">Concepto</Label>
          <Input id="mov-note" className="h-12" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <Button className="h-12 font-semibold" disabled={num(amount) <= 0 || !note.trim()} onClick={() => { dispatch({ type: "shift/movement", shiftId, kind, amount: num(amount), note: note.trim() }); setAmount(""); setNote(""); onOpenChange(false); toast.success("Movimiento registrado"); }}>
          Registrar
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export function ShiftReport({ shift, title }: { shift: CashShift; title: string }) {
  const orders = useDomain((d) => d.orders);
  const staff = useDomain((d) => d.staff);
  const s = shiftSummary({ orders }, shift);
  const c = shift.closing;
  return (
    <Receipt title={title}>
      <Row label="Cajero" value={staffName({ staff }, shift.cashierId)} />
      <Row label="Apertura" value={clock(shift.openedAt)} />
      {c && <Row label="Cierre" value={clock(c.at)} />}
      <Row label="Cuentas cobradas" value={String(s.closedOrders)} />
      <Rule />
      <Row label="Fondo inicial" value={money(shift.openingFloat)} />
      <Row label="Ventas efectivo" value={money(s.sales.EFECTIVO)} />
      <Row label="Ventas tarjeta" value={money(s.sales.TARJETA)} />
      <Row label="Ventas transferencia" value={money(s.sales.TRANSFERENCIA)} />
      <Row label="Entradas" value={money(s.entradas)} />
      <Row label="Salidas caja chica" value={`−${money(s.salidas)}`} />
      <Row label="Devoluciones" value={`−${money(s.devoluciones)}`} />
      <Rule />
      <Row label="Efectivo esperado" value={money(s.expectedCash)} bold />
      {c && (
        <>
          <Row label="Efectivo contado" value={money(c.countedCash)} />
          <Row label="Diferencia efectivo" value={money(round2(c.countedCash - c.expectedCash))} bold />
          <Row label="Diferencia tarjeta" value={money(round2(c.countedCard - c.expectedCard))} />
          <Row label="Diferencia transferencia" value={money(round2(c.countedTransfer - c.expectedTransfer))} />
          {c.note && <p className="mt-1">Nota: {c.note}</p>}
        </>
      )}
      <Rule />
      <Row label="Propinas por repartir" value={money(round2(s.tips.EFECTIVO + s.tips.TARJETA + s.tips.TRANSFERENCIA))} />
    </Receipt>
  );
}

function OrderTicket({ order }: { order: Order }) {
  const t = orderTotals(order);
  const labels: Record<PayMethod, string> = { EFECTIVO: "Efectivo", TARJETA: "Tarjeta", TRANSFERENCIA: "Transferencia" };
  return (
    <Receipt title={order.label}>
      {order.items.map((i) => <Row key={i.id} label={`${i.qty}× ${i.name}`} value={money(lineTotal(i))} />)}
      <Rule />
      <Row label="Subtotal" value={money(t.subtotal)} />
      {t.discount > 0 && <Row label={`Descuento ${order.discountPct}%`} value={`−${money(t.discount)}`} />}
      <Row label="Total" value={money(t.total)} bold />
      {order.payments.map((p) => <Row key={p.method} label={labels[p.method]} value={money(p.amount)} />)}
      {order.tip > 0 && <Row label="Propina" value={money(order.tip)} />}
      <Rule />
      <p className="text-center">¡Gracias por su visita!</p>
    </Receipt>
  );
}

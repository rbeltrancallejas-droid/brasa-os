import { Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, EyeOff, Lock } from "lucide-react";
import { useState } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ROLE_LABEL } from "@/features/auth/roles";
import { useSession, useStaff } from "@/features/auth/session";
import { difference, orderTotals, round2, shiftSummary } from "@/features/core/logic";
import { dispatch, useDomain } from "@/features/core/store";
import { cn } from "@/lib/utils";
import { money } from "@/shared/format";
import { ShiftReport } from "./CashierScreen";

const BILLS = [1000, 500, 200, 100, 50, 20];
const COINS = [20, 10, 5, 2, 1, 0.5];
const amount = (v: string) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) && n > 0 ? round2(n) : 0;
};
const pieces = (v: string) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function ClosingScreen() {
  const me = useStaff();
  const signOut = useSession((s) => s.signOut);
  const navigate = useNavigate();
  const shifts = useDomain((d) => d.shifts);
  const orders = useDomain((d) => d.orders);
  const [step, setStep] = useState<"inicio" | "conteo" | "conciliacion">("inicio");
  const [closedId, setClosedId] = useState<string | null>(null);
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [card, setCard] = useState("");
  const [transfer, setTransfer] = useState("");
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);

  const closed = shifts.find((s) => s.id === closedId);
  const shift = shifts.find((s) => s.status === "ABIERTO");

  const leave = () => {
    dispatch({ type: "audit/log", kind: "SESION", detail: `Salida de ${me.name} (${ROLE_LABEL[me.role]}) tras cierre de caja` });
    signOut();
    void navigate({ to: "/" });
  };

  if (closed) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-success bg-success/10 p-4">
          <Lock className="size-6 shrink-0 text-success" />
          <div>
            <h1 className="text-xl font-bold">Turno cerrado</h1>
            <p className="text-sm text-muted-foreground">Las cuentas de este turno quedaron bloqueadas.</p>
          </div>
        </div>
        <ShiftReport shift={closed} title="Corte Z · cierre definitivo" />
        <Button className="h-12 w-full text-base font-semibold" onClick={leave}>Cerrar sesión</Button>
      </div>
    );
  }

  if (!shift) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-xl font-bold">No hay una caja abierta</h1>
        <p className="mt-1 text-muted-foreground">Abre un turno en Caja para poder hacer un corte.</p>
        <Button asChild className="mt-4 h-12"><Link to="/caja">Ir a Caja</Link></Button>
      </div>
    );
  }

  const summary = shiftSummary({ orders }, shift);
  const openAccounts = orders.filter((o) => o.status === "ABIERTA" && orderTotals(o).subtotal > 0).length;
  const countedCash = round2(
    [...BILLS.map((d) => [`b${d}`, d] as const), ...COINS.map((d) => [`m${d}`, d] as const)].reduce(
      (s, [k, d]) => s + pieces(counts[k] ?? "") * d,
      0,
    ),
  );
  const rows = [
    { label: "Efectivo", counted: countedCash, expected: summary.expectedCash },
    { label: "Tarjeta (vouchers)", counted: amount(card), expected: summary.expectedCard },
    { label: "Transferencias", counted: amount(transfer), expected: summary.expectedTransfer },
  ];
  const mismatch = rows.some((r) => difference(r.counted, r.expected) !== 0);
  const tips = round2(summary.tips.EFECTIVO + summary.tips.TARJETA + summary.tips.TRANSFERENCIA);

  const denom = (key: string, value: number) => (
    <div key={key} className="grid grid-cols-[4.5rem_minmax(0,1fr)_6rem] items-center gap-2">
      <Label htmlFor={key} className="num">{money(value)}</Label>
      <Input id={key} inputMode="numeric" placeholder="0" className="num h-12 text-right" value={counts[key] ?? ""} onChange={(e) => setCounts((c) => ({ ...c, [key]: e.target.value }))} />
      <span className="num text-right text-sm text-muted-foreground">{money(pieces(counts[key] ?? "") * value)}</span>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Cierre de caja</h1>
        <ol className="mt-2 flex gap-2 text-sm">
          {(["inicio", "conteo", "conciliacion"] as const).map((s, i) => (
            <li key={s} className={cn("rounded-full border px-3 py-1", step === s ? "border-primary bg-primary font-semibold text-primary-foreground" : "bg-card text-muted-foreground")}>
              {i + 1}. {s === "inicio" ? "Tipo de corte" : s === "conteo" ? "Arqueo ciego" : "Conciliación"}
            </li>
          ))}
        </ol>
      </div>

      {step === "inicio" && (
        <div className="grid gap-5 md:grid-cols-2">
          <section className="space-y-3 rounded-xl border bg-card p-5">
            <h2 className="text-lg font-bold">Corte X · parcial</h2>
            <p className="text-sm text-muted-foreground">Informe del turno hasta ahora, para un cambio de turno. No cierra nada ni reinicia acumulados.</p>
            <ShiftReport shift={shift} title="Corte X · parcial" />
          </section>
          <section className="space-y-3 rounded-xl border bg-card p-5">
            <h2 className="text-lg font-bold">Corte Z · cierre definitivo</h2>
            <p className="text-sm text-muted-foreground">Cuentas el dinero sin ver lo que espera el sistema; después se compara al centavo y el turno queda bloqueado.</p>
            {openAccounts > 0 && (
              <p className="flex items-start gap-2 rounded-lg border border-warning bg-warning/20 p-3 text-sm">
                <AlertTriangle className="mt-0.5 size-5 shrink-0" />
                Quedan {openAccounts} {openAccounts === 1 ? "cuenta abierta" : "cuentas abiertas"} sin cobrar. No entran en este cierre.
              </p>
            )}
            <Button className="h-12 w-full text-base font-semibold" onClick={() => setStep("conteo")}>Iniciar Corte Z</Button>
          </section>
        </div>
      )}

      {step === "conteo" && (
        <section className="space-y-5 rounded-xl border bg-card p-5">
          <p className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm">
            <EyeOff className="mt-0.5 size-5 shrink-0" />
            Arqueo ciego: cuenta lo que hay físicamente. Las propinas se cuentan aparte; no las incluyas.
          </p>
          <div className="grid gap-6 md:grid-cols-2">
            <fieldset className="space-y-2"><legend className="mb-2 font-display font-bold">Billetes</legend>{BILLS.map((d) => denom(`b${d}`, d))}</fieldset>
            <fieldset className="space-y-2"><legend className="mb-2 font-display font-bold">Monedas</legend>{COINS.map((d) => denom(`m${d}`, d))}</fieldset>
          </div>
          <p className="flex items-baseline justify-between border-t pt-3"><span className="font-semibold">Efectivo contado</span><span className="num text-2xl font-bold">{money(countedCash)}</span></p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="vouchers">Total de vouchers de terminal</Label>
              <Input id="vouchers" inputMode="decimal" placeholder="0.00" className="num h-12 text-right" value={card} onChange={(e) => setCard(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="transfers">Total de transferencias</Label>
              <Input id="transfers" inputMode="decimal" placeholder="0.00" className="num h-12 text-right" value={transfer} onChange={(e) => setTransfer(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)]">
            <Button variant="outline" className="h-12" onClick={() => setStep("inicio")}>Atrás</Button>
            <Button className="h-12 text-base font-semibold" onClick={() => setStep("conciliacion")}>Terminar conteo y comparar</Button>
          </div>
        </section>
      )}

      {step === "conciliacion" && (
        <section className="space-y-5 rounded-xl border bg-card p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 font-medium">Concepto</th><th className="py-2 text-right font-medium">Contado</th><th className="py-2 text-right font-medium">Esperado</th><th className="py-2 text-right font-medium">Diferencia</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const diff = difference(r.counted, r.expected);
                  return (
                    <tr key={r.label} className="border-b last:border-0">
                      <td className="py-3 font-medium">{r.label}</td>
                      <td className="num py-3 text-right">{money(r.counted)}</td>
                      <td className="num py-3 text-right">{money(r.expected)}</td>
                      <td className="py-3 text-right">
                        <span className={cn("num inline-block rounded-md px-2 py-1 font-bold", diff === 0 ? "bg-success/15" : diff > 0 ? "bg-warning/30" : "danger-zone")}>
                          {diff === 0 ? "Cuadra" : `${diff > 0 ? "Sobrante" : "Faltante"} ${money(Math.abs(diff))}`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            Efectivo esperado = fondo inicial <span className="num">{money(shift.openingFloat)}</span> + ventas en efectivo <span className="num">{money(summary.sales.EFECTIVO)}</span> + entradas <span className="num">{money(summary.entradas)}</span> − salidas de caja chica <span className="num">{money(summary.salidas)}</span> − devoluciones <span className="num">{money(summary.devoluciones)}</span>.
          </p>
          <p className="flex items-center justify-between rounded-lg border p-3 text-sm"><span>Propinas por repartir</span><span className="num text-lg font-bold">{money(tips)}</span></p>
          {mismatch ? (
            <div className="space-y-2">
              <Label htmlFor="note" className="flex items-center gap-1.5"><AlertTriangle className="size-4" /> Justificación del descuadre (obligatoria)</Label>
              <Textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Explica el sobrante o faltante" />
            </div>
          ) : (
            <p className="flex items-center gap-2 text-sm font-medium"><CheckCircle2 className="size-5 text-success" /> Todo cuadra al centavo.</p>
          )}
          <div className="grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)]">
            <Button variant="outline" className="h-12" onClick={() => setStep("conteo")}>Volver a contar</Button>
            <Button className="h-12 text-base font-semibold" disabled={mismatch && note.trim().length < 5} onClick={() => setConfirming(true)}>Cerrar turno</Button>
          </div>
        </section>
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cerrar el turno definitivamente?</AlertDialogTitle>
            <AlertDialogDescription>El Corte Z bloquea las cuentas del turno y no se puede reabrir desde caja.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-12">Todavía no</AlertDialogCancel>
            <AlertDialogAction
              className="h-12"
              onClick={() => {
                dispatch({
                  type: "shift/close",
                  shiftId: shift.id,
                  closing: {
                    at: Date.now(), countedCash, countedCard: amount(card), countedTransfer: amount(transfer),
                    expectedCash: summary.expectedCash, expectedCard: summary.expectedCard,
                    expectedTransfer: summary.expectedTransfer, note: mismatch ? note.trim() : "", tips,
                  },
                });
                setClosedId(shift.id);
              }}
            >
              Sí, cerrar turno
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

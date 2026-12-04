import { useNavigate } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Lock, LogOut, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { avgPrepMinutes, inPrep, orderTotals, stockLevel } from "@/features/core/logic";
import { dispatch, signOutOtherTerminals, useDomain } from "@/features/core/store";
import type { Staff, Station } from "@/features/core/types";
import { money } from "@/shared/format";
import { ROLE_LABEL } from "./roles";
import { useSession, useStaff } from "./session";

interface Props {
  staff: Staff;
  leave: () => void;
  close: () => void;
}

/** Sign-out is never a bare button: each role sees what it must hand over before leaving. */
export function LogoutDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const staff = useStaff();
  const signOut = useSession((s) => s.signOut);
  const navigate = useNavigate();

  const leave = () => {
    dispatch({ type: "audit/log", kind: "SESION", detail: `Salida de ${staff.name} (${ROLE_LABEL[staff.role]})` });
    onOpenChange(false);
    signOut();
    void navigate({ to: "/" });
  };
  const props: Props = { staff, leave, close: () => onOpenChange(false) };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">Antes de salir, {staff.name.split(" ")[0]}</DialogTitle>
          <DialogDescription>{ROLE_LABEL[staff.role]} · revisa tu estación antes de cerrar sesión.</DialogDescription>
        </DialogHeader>
        {staff.role === "MESERO" && <WaiterExit {...props} />}
        {staff.role === "CAJERO" && <CashierExit {...props} />}
        {staff.role === "COCINA" && <StationExit {...props} station="COCINA" />}
        {staff.role === "BARMAN" && <StationExit {...props} station="BARRA" />}
        {staff.role === "INVENTARIO" && <StockExit {...props} />}
        {staff.role === "ADMIN" && <AdminExit {...props} />}
        {staff.role === "HOSTESS" && <HostExit {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-muted/50 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="num mt-1 text-lg font-bold">{value}</p>
    </div>
  );
}

function Check({ ok, icon: Icon = ok ? CheckCircle2 : AlertTriangle, children }: { ok: boolean; icon?: LucideIcon; children: ReactNode }) {
  return (
    <li className={`flex items-start gap-3 rounded-lg border p-3 text-sm ${ok ? "bg-card" : "border-warning bg-warning/15"}`}>
      <Icon className={`mt-0.5 size-5 shrink-0 ${ok ? "text-success" : "text-foreground"}`} />
      <span>{children}</span>
    </li>
  );
}

function ExitButton({ onClick, disabled = false, children = "Cerrar sesión" }: { onClick: () => void; disabled?: boolean; children?: ReactNode }) {
  return (
    <Button className="h-12 w-full text-base font-semibold" onClick={onClick} disabled={disabled}>
      <LogOut /> {children}
    </Button>
  );
}

function WaiterExit({ staff, leave }: Props) {
  const tables = useDomain((d) => d.tables);
  const orders = useDomain((d) => d.orders);
  const allStaff = useDomain((d) => d.staff);
  const [target, setTarget] = useState("");
  const open = tables.filter((t) => t.waiterId === staff.id && t.orderId !== null);
  const mine = orders.filter((o) => o.waiterId === staff.id && o.status === "PAGADA");
  const others = allStaff.filter((s) => s.role === "MESERO" && s.id !== staff.id);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Mesas atendidas" value={String(mine.length)} />
        <Stat label="Total vendido" value={money(mine.reduce((s, o) => s + orderTotals(o).total, 0))} />
        <Stat label="Propinas" value={money(mine.reduce((s, o) => s + o.tip, 0))} />
      </div>
      {open.length > 0 ? (
        <div className="space-y-3 rounded-lg border border-warning bg-warning/15 p-4">
          <p className="flex items-start gap-2 text-sm font-medium">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" />
            Tienes {open.length} {open.length === 1 ? "mesa abierta" : "mesas abiertas"} ({open.map((t) => t.name).join(", ")}). No puedes salir hasta entregarlas.
          </p>
          <Label htmlFor="transfer">Transferir mesas a otro mesero en turno</Label>
          <Select value={target} onValueChange={setTarget}>
            <SelectTrigger id="transfer" className="h-12 bg-card">
              <SelectValue placeholder="Elige a quién se las pasas" />
            </SelectTrigger>
            <SelectContent>
              {others.map((s) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="secondary"
            className="h-12 w-full border"
            disabled={!target}
            onClick={() => dispatch({ type: "table/transferAll", fromWaiterId: staff.id, toWaiterId: target })}
          >
            Transferir mesas
          </Button>
        </div>
      ) : (
        <ul><Check ok>No tienes mesas abiertas ni comandas activas.</Check></ul>
      )}
      <ExitButton onClick={leave} disabled={open.length > 0} />
    </div>
  );
}

function CashierExit({ staff, leave, close }: Props) {
  const shift = useDomain((d) => d.shifts.find((s) => s.status === "ABIERTO"));
  const lock = useSession((s) => s.lock);
  const navigate = useNavigate();
  const option = "touch flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors hover:bg-accent";
  return (
    <div className="space-y-3">
      <button type="button" className={option} onClick={() => { close(); lock(); }}>
        <Lock className="mt-0.5 size-6 shrink-0 text-primary" />
        <span>
          <span className="block font-display font-bold">Bloquear terminal temporalmente</span>
          <span className="text-sm text-muted-foreground">El turno de caja sigue abierto. Al regresar se pide tu PIN.</span>
        </span>
      </button>
      <button
        type="button"
        className={option}
        onClick={() => {
          if (!shift) return leave();
          close();
          void navigate({ to: "/corte" });
        }}
      >
        <LogOut className="mt-0.5 size-6 shrink-0 text-primary" />
        <span>
          <span className="block font-display font-bold">Finalizar turno y salir</span>
          <span className="text-sm text-muted-foreground">
            {shift
              ? `Hay una caja abierta${shift.cashierId === staff.id ? " a tu nombre" : ""}: primero se hace el cierre de caja (Corte X / Z).`
              : "No hay caja abierta. Puedes salir directamente."}
          </span>
        </span>
      </button>
    </div>
  );
}

function StationExit({ leave, station }: Props & { station: Station }) {
  const orders = useDomain((d) => d.orders);
  const pending = orders.filter((o) => o.status === "ABIERTA" && inPrep(o, station).length > 0);
  const items = pending.reduce((s, o) => s + inPrep(o, station).length, 0);
  const avg = avgPrepMinutes({ orders }, station);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Comandas en preparación" value={String(pending.length)} />
        <Stat label="Tiempo promedio hoy" value={avg === null ? "—" : `${avg.toFixed(1)} min`} />
      </div>
      <ul>
        <Check ok={pending.length === 0}>
          {pending.length === 0
            ? "Estación limpia: no quedan pedidos sin despachar."
            : `Quedan ${items} ${items === 1 ? "pedido" : "pedidos"} sin despachar (${pending.map((o) => o.label).join(", ")}). Avisa al siguiente turno antes de irte.`}
        </Check>
      </ul>
      <ExitButton onClick={leave}>{pending.length === 0 ? "Cerrar sesión" : "Relevar turno y salir"}</ExitButton>
    </div>
  );
}

function StockExit({ leave, close }: Props) {
  const drafts = useDomain((d) => d.purchaseOrders).filter((p) => p.status === "BORRADOR");
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        <Check ok={drafts.length === 0}>
          {drafts.length === 0
            ? "No hay órdenes de compra en borrador."
            : `Tienes ${drafts.length} ${drafts.length === 1 ? "orden de compra" : "órdenes de compra"} en borrador sin enviar (${drafts.map((p) => p.supplier).join(", ")}).`}
        </Check>
      </ul>
      {drafts.length > 0 && !confirm ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <Button className="h-12" onClick={close}>Volver a revisar</Button>
          <Button variant="outline" className="h-12" onClick={() => setConfirm(true)}>Salir de todos modos</Button>
        </div>
      ) : (
        <ExitButton onClick={leave}>{drafts.length > 0 ? "Sí, salir y dejar borradores" : "Cerrar sesión"}</ExitButton>
      )}
    </div>
  );
}

function AdminExit({ leave }: Props) {
  const openShifts = useDomain((d) => d.shifts.filter((s) => s.status === "ABIERTO").length);
  const critical = useDomain((d) => d.ingredients).filter((i) => stockLevel(i) === "CRITICO");
  const voids = useDomain((d) => d.audit.filter((a) => a.kind === "ANULACION").length);
  const [others, setOthers] = useState(false);
  return (
    <div className="space-y-4">
      <p className="font-display font-bold">Checklist ejecutivo de seguridad</p>
      <ul className="space-y-2">
        <Check ok={openShifts === 0}>
          {openShifts === 0 ? "Todas las cajas están cerradas." : `${openShifts} ${openShifts === 1 ? "caja permanece abierta" : "cajas permanecen abiertas"}.`}
        </Check>
        <Check ok={critical.length === 0}>
          {critical.length === 0
            ? "Sin alertas críticas de stock para mañana."
            : `Stock crítico para mañana: ${critical.map((i) => i.name).join(", ")}.`}
        </Check>
        <Check ok={voids === 0}>
          {voids === 0 ? "Sin anulaciones registradas hoy." : `${voids} ${voids === 1 ? "anulación registrada" : "anulaciones registradas"} hoy.`}
        </Check>
      </ul>
      <div className="flex items-center gap-3 rounded-lg border p-3">
        <Checkbox id="others" checked={others} onCheckedChange={(v) => setOthers(v === true)} className="size-5" />
        <Label htmlFor="others" className="leading-snug">Cerrar las sesiones activas en otras terminales</Label>
      </div>
      <p className="text-xs text-muted-foreground">Tu salida queda registrada en la bitácora de auditoría.</p>
      <ExitButton
        onClick={() => {
          if (others) signOutOtherTerminals();
          leave();
        }}
      />
    </div>
  );
}

function HostExit({ leave }: Props) {
  const reserved = useDomain((d) => d.tables).filter((t) => t.status === "RESERVADA");
  return (
    <div className="space-y-4">
      <ul>
        <Check ok={reserved.length === 0}>
          {reserved.length === 0
            ? "No quedan reservas pendientes por recibir."
            : `Quedan ${reserved.length} ${reserved.length === 1 ? "reserva" : "reservas"} por recibir: ${reserved.map((t) => `${t.reservation?.name ?? t.name} (${t.reservation?.time ?? ""})`).join(", ")}.`}
        </Check>
      </ul>
      <ExitButton onClick={leave} />
    </div>
  );
}

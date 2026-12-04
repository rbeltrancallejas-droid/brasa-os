import { Link, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStaff } from "@/features/auth/session";
import { orderTotals } from "@/features/core/logic";
import { dispatch, useDomain } from "@/features/core/store";
import { money } from "@/shared/format";
import { StationBoard } from "./StationBoard";

export function BarScreen() {
  const me = useStaff();
  const navigate = useNavigate();
  const orders = useDomain((d) => d.orders);
  const tabs = orders.filter((o) => o.tableId === null && o.status === "ABIERTA");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  return (
    <div className="space-y-8">
      <StationBoard
        station="BARRA"
        title="Barra"
        actions={
          <Button className="h-12 font-semibold" onClick={() => setOpen(true)}>
            <Plus /> Nueva cuenta de barra
          </Button>
        }
      />
      <section aria-label="Cuentas de barra">
        <h2 className="mb-3 text-xl font-bold">Cuentas de barra abiertas</h2>
        {tabs.length === 0 ? (
          <p className="text-muted-foreground">Ninguna por ahora.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {tabs.map((t) => (
              <li key={t.id}>
                <Link to="/comanda/$orderId" params={{ orderId: t.id }} className="flex min-h-16 items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 hover:border-primary">
                  <span className="truncate font-semibold">{t.label}</span>
                  <span className="num shrink-0">{money(orderTotals(t).total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Nueva cuenta de barra</DialogTitle>
            <DialogDescription>Se cobra en caja como cualquier otra cuenta.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              const orderId = dispatch({ type: "tab/open", name: name.trim(), staffId: me.id });
              setOpen(false);
              setName("");
              void navigate({ to: "/comanda/$orderId", params: { orderId } });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="tab-name">Nombre del cliente</Label>
              <Input id="tab-name" className="h-12" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
            </div>
            <Button type="submit" className="h-12 w-full font-semibold" disabled={!name.trim()}>Abrir cuenta</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { guard } from "@/features/auth/session";
import { CashierScreen } from "@/features/cashier/CashierScreen";
import { pageHead } from "@/shared/head";

export const Route = createFileRoute("/_authenticated/caja")({
  beforeLoad: () => guard("/caja"),
  head: () => pageHead("Caja", "Cobro de cuentas, propinas, descuentos autorizados y movimientos de caja."),
  component: CashierScreen,
});

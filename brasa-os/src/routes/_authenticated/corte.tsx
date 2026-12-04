import { createFileRoute } from "@tanstack/react-router";
import { guard } from "@/features/auth/session";
import { ClosingScreen } from "@/features/cashier/ClosingScreen";
import { pageHead } from "@/shared/head";

export const Route = createFileRoute("/_authenticated/corte")({
  beforeLoad: () => guard("/corte"),
  head: () => pageHead("Cierre de caja", "Corte X y Corte Z con arqueo ciego y conciliación al centavo."),
  component: ClosingScreen,
});

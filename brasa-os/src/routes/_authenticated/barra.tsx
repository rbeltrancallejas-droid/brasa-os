import { createFileRoute } from "@tanstack/react-router";
import { guard } from "@/features/auth/session";
import { BarScreen } from "@/features/stations/BarScreen";
import { pageHead } from "@/shared/head";

export const Route = createFileRoute("/_authenticated/barra")({
  beforeLoad: () => guard("/barra"),
  head: () => pageHead("Barra", "Cola de bebidas, recetas rápidas y cuentas directas de barra."),
  component: BarScreen,
});

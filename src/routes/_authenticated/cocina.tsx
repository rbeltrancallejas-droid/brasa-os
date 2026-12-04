import { createFileRoute } from "@tanstack/react-router";
import { guard } from "@/features/auth/session";
import { KitchenScreen } from "@/features/stations/KitchenScreen";
import { pageHead } from "@/shared/head";

export const Route = createFileRoute("/_authenticated/cocina")({
  beforeLoad: () => guard("/cocina"),
  head: () => pageHead("Cocina", "Tablero de cocina con comandas por prioridad y semáforo de tiempos."),
  component: KitchenScreen,
});

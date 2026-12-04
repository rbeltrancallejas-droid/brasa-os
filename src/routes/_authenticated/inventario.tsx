import { createFileRoute } from "@tanstack/react-router";
import { guard } from "@/features/auth/session";
import { InventoryScreen } from "@/features/inventory/InventoryScreen";
import { pageHead } from "@/shared/head";

export const Route = createFileRoute("/_authenticated/inventario")({
  beforeLoad: () => guard("/inventario"),
  head: () => pageHead("Inventario", "Insumos, lotes, mermas, escandallos y órdenes de compra."),
  component: InventoryScreen,
});

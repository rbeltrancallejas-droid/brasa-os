import { createFileRoute } from "@tanstack/react-router";
import { guard } from "@/features/auth/session";
import { OrderScreen } from "@/features/orders/OrderScreen";
import { pageHead } from "@/shared/head";

export const Route = createFileRoute("/_authenticated/comanda/$orderId")({
  beforeLoad: () => guard("/comanda"),
  head: () => pageHead("Comanda", "Toma de comanda con modificadores, tiempos y división de cuenta."),
  component: OrderPage,
});

function OrderPage() {
  const { orderId } = Route.useParams();
  return <OrderScreen orderId={orderId} />;
}

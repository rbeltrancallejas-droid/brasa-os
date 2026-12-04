import { createFileRoute } from "@tanstack/react-router";
import { guard } from "@/features/auth/session";
import { FloorScreen } from "@/features/floor/FloorScreen";
import { pageHead } from "@/shared/head";

export const Route = createFileRoute("/_authenticated/comedor")({
  beforeLoad: () => guard("/comedor"),
  head: () => pageHead("Comedor", "Mapa de mesas en vivo por zona, con estados, mesero y tiempo de estancia."),
  component: FloorScreen,
});

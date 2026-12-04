import { createFileRoute } from "@tanstack/react-router";
import { guard } from "@/features/auth/session";
import { AdminScreen } from "@/features/admin/AdminScreen";
import { pageHead } from "@/shared/head";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: () => guard("/admin"),
  head: () => pageHead("Panel", "Ventas, ticket promedio, ranking de meseros, ingeniería de menú y auditoría."),
  component: AdminScreen,
});

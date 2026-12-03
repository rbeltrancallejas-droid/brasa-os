import { useEffect } from "react";
import { createFileRoute, Navigate, Outlet, redirect } from "@tanstack/react-router";
import { useSession } from "@/features/auth/session";
import { bootDomain } from "@/features/core/store";
import { AppShell } from "@/features/shell/AppShell";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: () => {
    if (!useSession.getState().staff) throw redirect({ to: "/" });
  },
  component: Authenticated,
});

function Authenticated() {
  const staff = useSession((s) => s.staff);

  useEffect(() => {
    if (staff) void bootDomain();
  }, [staff]);

  if (!staff) return <Navigate to="/" />;
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
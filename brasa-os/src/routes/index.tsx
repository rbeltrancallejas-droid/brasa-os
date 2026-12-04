import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { Flame, KeyRound, Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PinPad } from "@/features/auth/PinPad";
import { homeFor, ROLE_LABEL } from "@/features/auth/roles";
import { useSession } from "@/features/auth/session";
import { STAFF } from "@/features/core/seed";
import { bootDomain, dispatch, useDomain } from "@/features/core/store";
import type { Staff } from "@/features/core/types";
import { authService, type SessionStaff } from "@/services/authService";
import { isMockMode } from "@/services/httpClient";
import { pageHead } from "@/shared/head";
import { Logo } from "@/shared/Logo";

export const Route = createFileRoute("/")({
  head: () => pageHead("Acceso", "Entra a BrasaOS con tu PIN o tu correo para abrir tu estación del restaurante."),
  component: Access,
});

function Access() {
  const staff = useSession((s) => s.staff);
  const signIn = useSession((s) => s.signIn);
  const signOut = useSession((s) => s.signOut);
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [pinError, setPinError] = useState("");

  const [ready, setReady] = useState(false);

  useEffect(() => {
    bootDomain();
    setReady(true);
  }, []);

  if (staff) return <Navigate to={homeFor(staff.role)} />;

  const enter = async (who: Staff, token?: string) => {
    signIn(who, token);
    await bootDomain();
    if (!useSession.getState().token || !useDomain.getState().booted) {
      signOut();
      throw new Error("No se pudo cargar el estado del restaurante. Verifica la conexión e intenta de nuevo.");
    }
    dispatch({ type: "audit/log", kind: "SESION", detail: `Entrada de ${who.name} (${ROLE_LABEL[who.role]})` });
    void navigate({ to: homeFor(who.role) });
  };

  const fromSession = (member: SessionStaff): Staff => ({
    ...member,
    pin: "",
    password: null,
    email: member.email ?? null,
  });

  const tryPin = async (pin: string) => {
    setPinError("");
    if (isMockMode()) {
      const who = STAFF.find((s) => s.pin === pin);
      if (!who) return false;
      void enter(who);
      return true;
    }

    try {
      const session = await authService.pinLogin(pin);
      await enter(fromSession(session.staff), session.token);
      return true;
    } catch (error) {
      setPinError(error instanceof Error ? error.message : "No se pudo iniciar sesión.");
      return false;
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (isMockMode()) {
      const who = STAFF.find(
        (s) => s.email !== null && s.email === email.trim().toLowerCase() && s.password === password,
      );
      if (!who) return setFormError("Correo o contraseña incorrectos.");
      await enter(who);
      return;
    }

    try {
      const session = await authService.emailLogin(email.trim().toLowerCase(), password);
      await enter(fromSession(session.staff), session.token);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No se pudo iniciar sesión.");
    }
  };

  return (
    <main data-ready={ready} className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-ember p-12 text-ember-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0" style={{ backgroundImage: "var(--gradient-ember)" }} aria-hidden="true" />
        <Logo className="relative" />
        <div className="relative max-w-lg">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-ember-foreground/20 px-3 py-1 text-sm">
            <Flame className="size-4 text-primary-glow" /> Culinary &amp; Hospitality ERP
          </p>
          <h1 className="text-5xl leading-[1.05] font-extrabold">
            Del comedor a la caja, todo el servicio al mismo fuego.
          </h1>
          <p className="mt-5 text-lg text-ember-foreground/75">
            Una comanda mueve mesa, cocina, barra, inventario y caja al mismo tiempo.
          </p>
        </div>
        <p className="relative text-sm text-ember-foreground/60">Comedor · Comandas · Cocina · Barra · Caja · Inventario</p>
      </section>

      <section className="flex flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <Logo className="mb-8 lg:hidden" />
          <h2 className="text-2xl font-bold">Abre tu estación</h2>
          <p className="mt-1 text-muted-foreground">PIN para el piso; correo para gerencia y almacén.</p>

          <Tabs defaultValue="pin" className="mt-6">
            <TabsList className="grid h-12 w-full grid-cols-2">
              <TabsTrigger value="pin" className="h-10 gap-2">
                <KeyRound className="size-4" /> PIN rápido
              </TabsTrigger>
              <TabsTrigger value="correo" className="h-10 gap-2">
                <Mail className="size-4" /> Correo
              </TabsTrigger>
            </TabsList>
            <TabsContent value="pin" className="pt-4">
              <PinPad onTry={tryPin} />
              {pinError && (
                <p role="alert" className="mt-3 text-center text-sm font-medium text-danger">
                  {pinError}
                </p>
              )}
            </TabsContent>
            <TabsContent value="correo" className="pt-6">
              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Correo corporativo</Label>
                  <Input id="email" type="email" autoComplete="username" className="h-12" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña</Label>
                  <Input id="password" type="password" autoComplete="current-password" className="h-12" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
                {formError && (
                  <p role="alert" className="danger-zone rounded-md px-3 py-2 text-sm font-medium">
                    {formError}
                  </p>
                )}
                <Button type="submit" className="h-12 w-full text-base font-semibold">
                  Entrar
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="mt-8 rounded-xl border bg-card p-4">
            <p className="text-sm font-semibold">Personal de ejemplo</p>
            <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {STAFF.map((s) => (
                <li key={s.id} className="flex justify-between gap-2">
                  <span className="truncate">{ROLE_LABEL[s.role]}</span>
                  <span className="num text-foreground">{s.pin}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              Correo: admin@brasaos.mx o almacen@brasaos.mx · contraseña brasa123
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

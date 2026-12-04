# BrasaOS · Arquitectura

## Estructura por dominios

```text
src/
  routes/                      Solo rutas: guardia de rol + head() + pantalla
    index.tsx                  Acceso (PIN / correo)
    _authenticated.tsx         Marco con sesión
    _authenticated/            comedor, comanda.$orderId, cocina, barra, caja, corte, inventario, admin
  features/
    auth/                      roles.ts (matriz rol → módulo), session.ts, PinPad, LogoutDialog, AdminPinDialog
    core/                      types.ts, reducer.ts (eventos → estado), logic.ts (cálculos puros), seed.ts, store.ts
    shell/                     AppShell: navegación lateral / inferior, avisos, bloqueo de terminal
    floor/ orders/ stations/ cashier/ inventory/ admin/   Una carpeta por módulo operativo
  shared/                      realtime.ts (transporte), format.ts, use-now.ts, head.ts, Logo
  test/                        Reglas de negocio (caja, división, roles, PEPS, enrutamiento)
```

Cada ruta se carga por separado, así que cada rol descarga solo sus pantallas.

## Estado y tiempo real

- **Una sola vía de escritura:** `dispatch(evento)` en `features/core/store.ts`. Toda acción (sentar mesa, enviar comanda, cobrar, merma) es un evento con id, hora y autor.
- **Transición atómica:** `applyEvent` en `reducer.ts` aplica el evento completo: enviar una comanda cambia el estado de la mesa, reparte platillos a cocina y bebidas a barra y descuenta inventario (PEPS) en el mismo paso.
- **Interfaz optimista:** la pantalla se actualiza al instante; el evento sale por el transporte y, si este lo rechaza, se restaura el estado anterior y se avisa.
- **Transporte (`shared/realtime.ts`):** hoy enlaza las pestañas del mismo navegador (un mesero en una pestaña, cocina en otra). Es el punto donde entra el canal del servidor: los eventos entrantes invalidan y actualizan el estado sin sondeo, por lo que no hay lecturas viejas que esperar a que caduquen.
- **Sesión:** `features/auth/session.ts`, en memoria durante la etapa de datos de ejemplo.

## Pendiente al pasar a datos reales (Lovable Cloud)

- Cuentas con contraseña y sesiones reales; PIN verificado en el servidor.
- Tablas para mesas, comandas, turnos de caja, inventario y auditoría, con permisos por rol.
- Canal en vivo entre dispositivos y cola local para microcortes de red.

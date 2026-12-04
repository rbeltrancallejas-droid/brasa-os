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

## Estado, persistencia y tiempo real

- **Escritura de dominio:** `dispatch(evento)` crea un evento con ID, hora y usuario. En modo mock lo aplica el reducer local y usa `BroadcastChannel`; en modo real lo aplica optimistamente, lo envía a `POST /api/events` y el backend confirma la transacción PostgreSQL antes de notificar a otros clientes.
- **Fuente autoritativa:** `applyEvent` mantiene la proyección del frontend; `src/modules/events/handlers` persiste los cambios equivalentes en PostgreSQL. El ID de orden que produce `table/seat` o `tab/open` es el mismo en ambos lados.
- **Bootstrap:** `GET /api/bootstrap` carga los dominios. Incluye órdenes, mesas, menú, inventario, turnos, avisos y auditoría.
- **WebSocket:** `/ws` autentica el mismo identificador de sesión opaco que usa REST. El cliente recupera bootstrap al conectar o reconectar para reparar eventos perdidos y aplica los eventos de otros terminales.
- **Autenticación:** PIN y correo se validan en Express; el token bearer es un ID de sesión aleatorio almacenado en `user_sessions`. Los descuentos y anulaciones requieren un comprobante JWT de autorización de administrador ligado a la sesión solicitante y con vencimiento de cinco minutos.
- **Permisos:** el frontend protege rutas para UX; el backend vuelve a comprobar los roles al recibir eventos.

## Consideraciones operativas

- Aplicar `db/schema.sql` en instalaciones nuevas. Para bases ya existentes, ejecutar `db/migrations/001_sessions_cash_and_notices.sql` con una cuenta que pueda crear tablas e índices.
- Configurar `JWT_SECRET` con al menos 32 caracteres aleatorios. Usarlo solo como secreto de firma para aprobaciones de administrador; la sesión bearer se valida contra PostgreSQL.
- `VITE_USE_MOCKS=true` habilita los datos demo. Para integrar API y WebSocket se requiere `VITE_USE_MOCKS=false`, PostgreSQL inicializado y el backend disponible.
- Si falla el envío de un evento, el frontend vuelve a pedir el estado persistido; no restaura una copia anterior completa que pudiera borrar eventos concurrentes.

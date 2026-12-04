# BrasaOS · Contrato de API REST y WebSocket (Frontend ↔ Express + PostgreSQL)

Base URL en desarrollo: `http://localhost:4000/api`  
Base URL en producción (AWS EC2 + Nginx): `/api`  
Autenticación: Header `Authorization: Bearer <sessionId>` en rutas protegidas. El `sessionId` es aleatorio, opaco, revocable y se valida contra `user_sessions`; no es un JWT.

---

## 1. Autenticación

### `POST /api/auth/pin-login`
Acceso rápido por PIN numérico (piso, cocina, barra, caja).
- **Body:** `{ "pin": "1111" }`
- **Respuesta `200`:** `{ "token": "<JWT>", "staff": { "id": "...", "name": "...", "role": "ADMIN", "email": "..." } }`
- **Error `401`:** `{ "message": "PIN inválido o usuario inactivo." }`

### `POST /api/auth/login`
Acceso por correo y contraseña (gerencia y almacén).
- **Body:** `{ "email": "admin@brasaos.mx", "password": "..." }`
- **Respuesta `200`:** `{ "token": "<JWT>", "staff": { ... } }`

### `POST /api/auth/verify-admin-pin`
Valida el PIN de un usuario con rol `ADMIN` para autorizar descuentos, cortesías o cancelaciones.
- **Body:** `{ "pin": "1111" }`
- **Respuesta `200`:** `{ "authorized": true, "adminName": "Nombre Admin", "authorizationToken": "<JWT de 5 minutos>" }`
- El comprobante se limita a descuentos/anulaciones, está ligado a la sesión que lo solicitó y el backend vuelve a comprobar que el administrador siga activo.
- **Error `403`:** PIN inválido.

### `POST /api/auth/logout` y `POST /api/auth/sign-out-others`
Invalidan la sesión actual o cierran otras terminales abiertas.
- **Respuesta:** `204 No Content`

---

## 2. Estado Inicial y Eventos Operativos

### `GET /api/bootstrap`
Devuelve la fotografía inicial del restaurante al iniciar sesión o recargar la terminal.
- **Respuesta `200`:** Objeto `Domain` (definido en `src/features/core/types.ts`):
  `{ version, staff, tables, menu, ingredients, orders, shifts, waste, purchaseOrders, notices, audit }`

### `POST /api/events`
Recibe los eventos atómicos emitidos por `dispatch()` en el frontend (mesas, comandas, estaciones, caja, inventario, compras, avisos y auditoría).
- **Body:** `{ "from": "<clientId>", "event": { "id": "...", "at": 1730000000000, "by": "<staffId>", "type": "...", ... } }`
- **Comportamiento:** comprueba el rol y el tipo de evento; ejecuta en una transacción PostgreSQL; aplica idempotencia por ID; incrementa `version` y notifica a los demás clientes WebSocket. El usuario autor del evento se toma de la sesión autenticada, no del payload.
- Los eventos `order/discount` y `order/void` deben incluir `authorizationToken` obtenido por `verify-admin-pin`.
- **Respuesta `200`:** `{ "ok": true, "version": 42 }`
- **Error `400` / `409` / `500`:** `{ "message": "Motivo del rechazo" }` (el frontend revierte automáticamente el estado optimista en pantalla).

---

## 3. Tiempo Real (WebSocket)

### `WS /ws?token=<JWT>`
Canal bidireccional para sincronizar comedor, cocina, barra y caja sin polling.
- **Mensajes emitidos por el servidor:**
  - `{ "kind": "event", "from": "<clientId>", "event": { ... } }`
  - `{ "kind": "snapshot", "from": "server", "state": { ...Domain } }`
    - `{ "kind": "sign-out", "from": "server" }` para sesiones revocadas.
    - El servidor revoca y desconecta solo otras sesiones del mismo usuario, no las sesiones de otros empleados.

---

## 4. Esquema PostgreSQL
El esquema implementado está en `brasa-os-backend/db/schema.sql`; incluye sesiones, mesas, menú/recetas, órdenes/partidas, inventario/lotes PEPS, turnos/movimientos de caja, mermas, compras, avisos, auditoría e idempotencia de eventos. En instalaciones existentes ejecutar la migración `brasa-os-backend/db/migrations/001_sessions_cash_and_notices.sql`.
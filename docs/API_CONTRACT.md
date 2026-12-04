# BrasaOS · Contrato de API REST y WebSocket (Frontend ↔ Express + PostgreSQL)

Base URL en desarrollo: `http://localhost:4000/api`  
Base URL en producción (AWS EC2 + Nginx): `/api`  
Autenticación: Header `Authorization: Bearer <JWT>` en todas las rutas protegidas.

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
- **Respuesta `200`:** `{ "authorized": true, "adminName": "Nombre Admin" }`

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
Recibe los eventos atómicos emitidos por `dispatch()` en el frontend (sentar mesa, agregar/enviar comanda, avanzar estado en KDS, cobrar orden, abrir/cerrar turno, registrar merma, etc.).
- **Body:** `{ "from": "<clientId>", "event": { "id": "...", "at": 1730000000000, "by": "<staffId>", "type": "...", ... } }`
- **Comportamiento esperado:** Ejecuta la transacción en PostgreSQL, incrementa `version` y reenvía el evento por WebSocket a los demás clientes conectados.
- **Respuesta `200`:** `{ "ok": true, "version": 42 }`
- **Error `400` / `409` / `500`:** `{ "message": "Motivo del rechazo" }` (el frontend revierte automáticamente el estado optimista en pantalla).

---

## 3. Tiempo Real (WebSocket)

### `WS /ws?token=<JWT>`
Canal bidireccional para sincronizar comedor, cocina, barra y caja sin polling.
- **Mensajes emitidos por el servidor:**
  - `{ "kind": "event", "from": "<clientId>", "event": { ... } }`
  - `{ "kind": "snapshot", "from": "server", "state": { ...Domain } }`
  - `{ "kind": "sign-out-others", "from": "<clientId>" }`

---

## 4. Tablas sugeridas en PostgreSQL
`staff`, `dining_tables`, `menu_items`, `menu_item_recipes`, `orders`, `order_items`, `payments`, `ingredients`, `ingredient_lots` (PEPS), `cash_shifts`, `cash_movements`, `waste_logs`, `purchase_orders`, `notices`, `audit_logs`.
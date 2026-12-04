# BrasaOS

Sistema POS y de gestión operativa para restaurantes y bares. Incluye una aplicación web para las terminales del restaurante y una API independiente para persistir y sincronizar la operación.

## Componentes

| Componente | Tecnología | Ubicación |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS | `brasa-os/` |
| Backend | Node.js, Express, REST y WebSocket | `brasa-os-backend/` |
| Base de datos | PostgreSQL | esquema en `brasa-os-backend/db/schema.sql` |

El frontend ofrece comedor y comandas, estaciones KDS de cocina y barra, caja, cortes, inventario, compras y administración. Con el backend conectado, el estado operativo se guarda en PostgreSQL y se sincroniza entre terminales mediante eventos y WebSocket. El modo demo permite probar la interfaz sin backend.

## Requisitos

- Node.js 20 LTS o superior y npm 10 o superior.
- PostgreSQL para ejecutar el sistema conectado al backend.

## Inicio rápido: modo demo

Este modo solo requiere el frontend y usa datos locales de demostración.

Desde la carpeta del proyecto:

```powershell
cd .\brasa-os
npm install
Copy-Item .env.example .env
```

Confirma que el `.env` del frontend tenga:

```env
VITE_USE_MOCKS=true
```

Inicia Vite:

```powershell
npm run dev
```

Abre la dirección que muestra Vite, normalmente `http://localhost:5173`.

## Inicio completo: frontend, API y PostgreSQL

### 1. Crear la base de datos

Inicia PostgreSQL y crea una base vacía llamada `brasaos`. Por ejemplo, desde PowerShell:

```powershell
psql -U postgres -c "CREATE DATABASE Brasa-os;"
```

Si prefieres, puedes crearla desde pgAdmin.

### 2. Configurar y preparar el backend

Abre una terminal desde la carpeta principal del proyecto:

```powershell
cd .\brasa-os-backend
npm install
Copy-Item .env.example .env
```

Edita `brasa-os-backend/.env` y configura la conexión a tu PostgreSQL y un secreto JWT propio:

```env
PORT=4000
DATABASE_URL=postgres://postgres:tu_password@localhost:5432/brasaos
JWT_SECRET=usa_un_secreto_aleatorio_de_32_caracteres_o_mas
CORS_ORIGIN=http://localhost:5173
```

Sustituye `tu_password` y no uses el secreto de ejemplo en un entorno real. Luego crea las tablas y carga los datos de demostración:

```powershell
psql -U postgres -d brasaos -f db/schema.sql
npm run seed
```

### 3. Configurar e iniciar el frontend

En una segunda terminal, desde la carpeta principal del proyecto:

```powershell
cd .\brasa-os
npm install
Copy-Item .env.example .env
```

Para utilizar el backend, el `.env` del frontend debe contener:

```env
VITE_API_URL=http://localhost:4000/api
VITE_WS_URL=http://localhost:4000
VITE_USE_MOCKS=false
```

### 4. Iniciar ambos servidores

En la terminal del backend:

```powershell
npm run dev
```

En la terminal del frontend:

```powershell
npm run dev
```

Mantén ambas terminales abiertas. La interfaz estará en `http://localhost:5173`; la API escucha en el puerto `4000`. Puedes comprobar la API y la conexión a la base de datos en `http://localhost:4000/api/health`.

> Vite lee las variables `VITE_*` al arrancar. Si cambias el `.env` del frontend, detén y vuelve a iniciar `npm run dev`.

## Datos de prueba

El comando `npm run seed` crea usuarios, mesas, platillos e ingredientes de demostración. Los PIN de acceso local son:

| Rol | PIN |
| --- | --- |
| Administrador | `1111` |
| Mesero | `2222` |
| Cajero | `3333` |
| Cocina | `4444` |
| Barra | `5555` |
| Hostess | `6666` |
| Inventario | `7777` |

Son credenciales de desarrollo únicamente. No las uses en producción; el seeder está en [`brasa-os-backend/db/seed.js`](./brasa-os-backend/db/seed.js).

## Base de datos y migraciones

- Para una base de datos nueva, usa `brasa-os-backend/db/schema.sql` y luego `npm run seed`.
- Para una base existente creada con un esquema anterior, revisa y aplica solo las migraciones que aún no se hayan ejecutado, en orden:
  - `brasa-os-backend/db/migrations/001_sessions_cash_and_notices.sql`: agrega soporte de sesiones, caja y avisos.
  - `brasa-os-backend/db/migrations/002_order_item_extras.sql`: agrega extras a las partidas de comandas.
- No ejecutes el esquema completo sobre una base existente sin respaldo: puede contener datos que quieras conservar.

Para aplicar migraciones pendientes, ejecuta desde `brasa-os-backend/`:

```powershell
psql -U postgres -d brasaos -f db/migrations/001_sessions_cash_and_notices.sql
psql -U postgres -d brasaos -f db/migrations/002_order_item_extras.sql
```

No vuelvas a ejecutar una migración que ya se aplicó; el proyecto no incluye todavía un gestor automático de versiones de esquema.

## API, eventos y tiempo real

La API implementa:

- `GET /api/health`: comprueba que Express puede consultar PostgreSQL.
- `/api/auth`: acceso por PIN o correo, verificación de PIN de administrador y gestión de sesiones.
- `GET /api/bootstrap`: carga el estado inicial de la operación.
- `POST /api/events`: valida y persiste cambios operativos en transacciones PostgreSQL.
- `/ws`: sincroniza eventos y actualizaciones entre terminales mediante WebSocket.

El frontend usa el proxy de Vite para enviar `/api` y `/ws` al backend local. El contrato de endpoints, eventos y mensajes se encuentra en [`brasa-os/docs/API_CONTRACT.md`](./brasa-os/docs/API_CONTRACT.md); la arquitectura se describe en [`brasa-os/docs/ARQUITECTURA.md`](./brasa-os/docs/ARQUITECTURA.md).

## Scripts disponibles

Ejecuta los scripts del frontend desde `brasa-os/`:

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia Vite en desarrollo. |
| `npm test` | Ejecuta las pruebas con Vitest. |
| `npm run build` | Valida tipos y genera el build de producción en `dist/`. |
| `npm run preview` | Previsualiza el build de producción. |
| `npm run lint` | Ejecuta ESLint. |

Ejecuta los scripts del backend desde `brasa-os-backend/`:

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia Express con reinicio automático mediante nodemon. |
| `npm start` | Inicia Express sin nodemon. |
| `npm run seed` | Carga o actualiza los datos de demostración. |

## Publicar y compartir

En desarrollo, `localhost` solo es accesible desde la computadora donde se ejecutan los procesos. Para que otras personas usen la misma instancia, despliega el frontend y el backend en un servidor accesible; no expongas PostgreSQL ni el puerto `4000` directamente a Internet.

El frontend puede compilarse con `npm run build`. Hay una configuración de ejemplo de Nginx en [`brasa-os/deploy/nginx.conf`](./brasa-os/deploy/nginx.conf) que sirve la SPA y hace proxy de `/api` y `/ws` al backend. En producción, configura `VITE_API_URL=/api` y asegúrate de que Nginx, Express y PostgreSQL estén configurados para el entorno de despliegue. Mantén `JWT_SECRET`, credenciales de base de datos y archivos `.env` fuera del repositorio.

Guía general para publicar el frontend:

1. Desde `brasa-os/`, define `VITE_API_URL=/api`, `VITE_WS_URL=` y `VITE_USE_MOCKS=false` en el entorno de build. Al dejar `VITE_WS_URL` vacío, el frontend usa el mismo origen y Nginx enruta `/ws`.
2. Ejecuta `npm run build` y publica el contenido de `brasa-os/dist/` en el directorio configurado como `root` en Nginx.
3. Configura Express en el puerto interno `4000`, PostgreSQL y el `CORS_ORIGIN` adecuado.
4. Configura Nginx con `brasa-os/deploy/nginx.conf`, verifica con `sudo nginx -t` y recarga Nginx.
5. Expón únicamente los puertos necesarios para el acceso web y administración. Mantén los puertos de PostgreSQL y Express privados detrás de Nginx.

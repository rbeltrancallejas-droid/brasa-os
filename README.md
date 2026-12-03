# 🔥 BrasaOS · Frontend

> **Sistema POS y Gestión Operativa de Restaurante y Bar**

Aplicación web **SPA (Single Page Application)** desarrollada con **React + TypeScript + Vite + Tailwind CSS v4** para la gestión integral de un restaurante y bar: comedor, comandas, estaciones KDS (cocina y barra), caja, corte de turno, inventario y administración.

El proyecto cuenta con una arquitectura **100% desacoplada**, lista para integrarse con un backend independiente en **Node.js + Express (API REST JSON)**, base de datos **PostgreSQL** y despliegue en **AWS EC2 detrás de Nginx**.

---

## 📋 Tabla de Contenidos

- [Stack Tecnológico](#stack-tecnológico)
- [Estructura del Repositorio](#estructura-del-repositorio)
- [Alcance de Integración (Estrategia Híbrida)](#alcance-de-integración-estrategia-híbrida)
- [Instalación y Ejecución Local](#instalación-y-ejecución-local)
- [Scripts Disponibles](#scripts-disponibles)
- [Guía de Integración para Backend (Express + PostgreSQL)](#guía-de-integración-para-backend-express--postgresql)
- [Despliegue en AWS EC2 con Nginx](#despliegue-en-aws-ec2-con-nginx)

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Frontend (este repo)** | React 19, TypeScript, Vite 6, Tailwind CSS v4, shadcn/ui, TanStack Router, TanStack Query, Zustand, Immer |
| **Backend (Parte 2)** | Node.js + Express (API RESTful JSON) |
| **Base de Datos (Parte 2)** | PostgreSQL (Relacional) |
| **Despliegue (Parte Final)** | AWS EC2 + Nginx (archivos estáticos `dist/` + proxy inverso `/api`) |
| **Pruebas** | Vitest + Testing Library |

---

## 📁 Estructura del Repositorio

```text
brasa-os/
├── deploy/
│   └── nginx.conf              # Configuración de Nginx para AWS EC2 (SPA + proxy /api y /ws)
├── docs/
│   ├── ARQUITECTURA.md         # Diseño interno de estado, eventos y dominios
│   └── API_CONTRACT.md         # Contrato completo de endpoints REST y WebSocket
├── public/                     # Recursos estáticos (favicon, robots)
├── src/
│   ├── components/ui/          # Componentes reutilizables (shadcn/ui)
│   ├── features/               # Módulos operativos por dominio
│   │   ├── admin/              # Panel administrativo
│   │   ├── auth/               # PinPad, roles, sesión persistente, AdminPinDialog, LogoutDialog
│   │   ├── cashier/            # Cobro de cuentas, tickets y corte de caja
│   │   ├── core/               # Tipos (types.ts), reducer, lógica pura, seed y store global
│   │   ├── floor/              # Mapa de mesas y estados del comedor
│   │   ├── inventory/          # Control de insumos, lotes PEPS y mermas
│   │   ├── orders/             # Toma y edición de comandas
│   │   ├── shell/              # AppShell (barra lateral, reloj, bloqueo de terminal)
│   │   └── stations/           # Tableros KDS de Cocina y Barra
│   ├── routes/                 # Rutas protegidas por rol (TanStack Router)
│   ├── services/               # Capa desacoplada hacia Express (httpClient, authService, apiTransport)
│   ├── shared/                 # Utilidades compartidas (formato, transporte local, reloj)
│   ├── test/                   # Pruebas unitarias de enrutamiento y reglas de negocio
│   └── main.tsx                # Punto de entrada SPA
├── .env.example                # Plantilla de variables de entorno
├── index.html                  # Documento HTML raíz
├── package.json                # Dependencias y scripts (npm)
└── vite.config.ts              # Configuración de Vite + proxy local hacia Express (:4000)
```

---

## 🔗 Alcance de Integración (Estrategia Híbrida)

Para la integración con **Node.js/Express + PostgreSQL**, el sistema operará en **modo híbrido**: **2 módulos principales** persistirán y consultarán datos reales desde la API REST y PostgreSQL, mientras que el resto permanecerá operando en Frontend puro (estado local/semilla del navegador) sin afectar la navegación ni la demostración completa del sistema.

| Módulo | Ruta(s) | Modo de Operación | Persistencia |
| :--- | :--- | :--- | :--- |
| **1. Comedor y Comandas** *(Integrado)* | `/comedor`, `/comanda/$orderId` | Frontend + Backend + PostgreSQL | Tablas `dining_tables`, `menu_items`, `orders`, `order_items` |
| **2. Inventario** *(Integrado)* | `/inventario` | Frontend + Backend + PostgreSQL | Tablas `ingredients`, `ingredient_lots`, `waste_logs`, `purchase_orders` |
| **Acceso y Sesión** *(Soporte)* | `/` | Híbrido (PIN local o `POST /api/auth/pin-login`) | `sessionStorage` + JWT opcional |
| **Cocina KDS** | `/cocina` | Solo Frontend | Estado local en memoria / `BroadcastChannel` |
| **Barra KDS** | `/barra` | Solo Frontend | Estado local en memoria / `BroadcastChannel` |
| **Caja y Cobros** | `/caja` | Solo Frontend | Estado local en memoria |
| **Corte de Caja** | `/corte` | Solo Frontend | Estado local en memoria |
| **Administración** | `/admin` | Solo Frontend | Estado local en memoria |

> **Nota:** Si el equipo decide sustituir **Inventario** por **Caja y Cobros** como segundo módulo conectado a PostgreSQL, la arquitectura en `src/services/httpClient.ts` y `docs/API_CONTRACT.md` ya contempla ambos esquemas sin cambios estructurales en la interfaz.

---

## 🚀 Instalación y Ejecución Local

### Requisitos previos

- **Node.js** `v20 LTS` o superior
- **npm** `v10` o superior

### Pasos

1. **Clonar el repositorio:**

```bash
git clone [https://github.com/rbeltrancallejas-droid/brasa-os.git](https://github.com/rbeltrancallejas-droid/brasa-os.git)
cd brasa-os
```

2. **Instalar dependencias:**

```bash
npm install
```

3. **Configurar variables de entorno:**

Copia la plantilla `.env.example` a un archivo local `.env`:

```bash
cp .env.example .env
```

Configuración inicial para pruebas en modo Frontend (`VITE_USE_MOCKS=true`):

```env
VITE_API_URL=http://localhost:4000/api
VITE_WS_URL=http://localhost:4000
VITE_USE_MOCKS=true
```

4. **Iniciar el servidor de desarrollo:**

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`.

---

## 📜 Scripts Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Levanta Vite en modo desarrollo con proxy automático de `/api` hacia `http://localhost:4000`. |
| `npm test` | Ejecuta las pruebas unitarias con Vitest (`brasaos-rules.test.ts` y `app-routing.test.tsx`). |
| `npm run build` | Valida tipos con TypeScript (`tsc --noEmit`) y genera el bundle estático de producción en `dist/`. |
| `npm run preview` | Previsualiza localmente el build compilado de `dist/`. |

---

## 🔌 Guía de Integración para Backend (Express + PostgreSQL)

Toda la comunicación HTTP del frontend se centraliza en `src/services/httpClient.ts`, el cual lee `VITE_API_URL`, adjunta el encabezado `Authorization: Bearer <token>` y gestiona errores `401`, `403` y `500`.

### Endpoints mínimos requeridos

#### Módulo 1: Comedor y Comandas

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/tables` | Lista las mesas con su estado actual (`LIBRE`, `OCUPADA`, `ESPERANDO_CUENTA`, `POR_LIMPIAR`). |
| `PATCH` | `/api/tables/:id/status` | Actualiza el estado o asignación de una mesa. |
| `GET` | `/api/menu` | Devuelve el catálogo de platillos y bebidas. |
| `POST` | `/api/orders` | Abre una nueva comanda asociada a una mesa. |
| `GET` | `/api/orders/:id` | Obtiene el detalle completo de una comanda y sus partidas (`order_items`). |
| `POST` | `/api/orders/:id/items` | Agrega o actualiza partidas dentro de la comanda. |

#### Módulo 2: Inventario

| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/inventory` | Lista ingredientes/insumos con stock actual, mínimo, crítico y lotes. |
| `POST` | `/api/inventory/movements` | Registra entradas, salidas o mermas (`waste_logs`) actualizando existencias en PostgreSQL. |
| `POST` | `/api/inventory/purchase-orders` | Registra una orden de compra a proveedor. |

> Para consultar el detalle completo de contratos JSON, autenticación por PIN y eventos, revisar [`docs/API_CONTRACT.md`](./docs/API_CONTRACT.md) y las interfaces TypeScript en [`src/features/core/types.ts`](./src/features/core/types.ts).

### Cómo activar la conexión real

1. Levantar el servidor de **Node.js + Express** en el puerto `4000` conectado a **PostgreSQL**.
2. Actualizar el archivo `.env` del frontend:

```env
VITE_API_URL=http://localhost:4000/api
VITE_USE_MOCKS=false
```

3. Reiniciar `npm run dev`. Los 2 módulos conectados consumirán directamente la API REST, mientras los demás módulos continuarán operando desde el frontend.

---

## ☁️ Despliegue en AWS EC2 con Nginx

1. **Generar el build de producción** (asegurando `VITE_API_URL=/api` en `.env.production` para evitar errores de CORS):

```bash
npm run build
```

2. **Subir los archivos estáticos** de la carpeta `dist/` a la instancia EC2 en:

```text
/var/www/brasaos-frontend/dist
```

3. **Configurar Nginx** utilizando el archivo incluido en el repositorio:

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/brasaos
sudo ln -s /etc/nginx/sites-available/brasaos /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

4. **Configurar el Security Group en AWS EC2:**
   - **Abrir al exterior únicamente:** `22` (SSH), `80` (HTTP) y `443` (HTTPS).
   - **Mantener cerrados al exterior:** `4000` (Express) y `5432` (PostgreSQL), ya que Nginx actúa como proxy inverso interno hacia `127.0.0.1:4000`.
# 🔥 BrasaOS · Frontend

> **Sistema POS y Gestión Operativa de Restaurante y Bar**

Aplicación web **SPA (Single Page Application)** desarrollada con **React + TypeScript + Vite + Tailwind CSS v4** para la gestión integral de un restaurante y bar: comedor, comandas, estaciones KDS (cocina y barra), caja, corte de turno, inventario y administración.

El frontend funciona en modo demo o conectado al backend independiente en **Node.js + Express**, con persistencia **PostgreSQL** y sincronización en tiempo real por **WebSocket**. La carpeta `brasa-os-backend/` contiene la API y su esquema.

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

## 🔗 Alcance de Integración

`VITE_USE_MOCKS=true` habilita los datos demo locales y `BroadcastChannel`. Con `VITE_USE_MOCKS=false`, los módulos operativos envían sus eventos a Express y los datos del dominio se guardan en PostgreSQL.

| Módulo | Ruta(s) | Modo de Operación | Persistencia |
| :--- | :--- | :--- | :--- |
| **Acceso y sesión** | `/` | PIN/correo verificados por backend; sesión revocable |
| **Comedor y comandas** | `/comedor`, `/comanda/$orderId` | Eventos transaccionales PostgreSQL |
| **Cocina y barra KDS** | `/cocina`, `/barra` | Estado compartido por eventos/WebSocket |
| **Caja y corte** | `/caja`, `/corte` | Turnos, movimientos, cobros y cierres persistidos |
| **Inventario y compras** | `/inventario` | Lotes PEPS, mermas y órdenes de compra |
| **Administración** | `/admin` | Bootstrap compartido; mutaciones operativas autorizadas por rol |

El contrato de eventos y el esquema están descritos en [`docs/API_CONTRACT.md`](./docs/API_CONTRACT.md) y `brasa-os-backend/db/schema.sql`.

---

## 🚀 Instalación y Ejecución Local

### Requisitos previos

- **Node.js** `v20 LTS` o superior
- **npm** `v10` o superior

### Pasos

1. **Instalar las dependencias** del frontend y backend:

```bash
cd brasa-os
npm install
cd ../brasa-os-backend
npm install
```

2. **Preparar PostgreSQL** y crear el esquema/semillas:

```bash
psql -U postgres -d brasaos -f db/schema.sql
npm run seed
```

3. **Configurar variables de entorno:** copia `brasa-os-backend/.env.example` a `brasa-os-backend/.env` y define `DATABASE_URL` y un `JWT_SECRET` aleatorio de al menos 32 caracteres. Copia `brasa-os/.env.example` a `brasa-os/.env`; deja `VITE_USE_MOCKS=false` para conectar o cámbialo a `true` para la demo local.

4. **Iniciar ambos procesos** en terminales separadas:

```bash
cd brasa-os-backend
npm run dev
```

```bash
cd brasa-os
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

Toda la comunicación REST se centraliza en `src/services/httpClient.ts`; `dispatch()` envía los cambios a `POST /api/events`. El backend expone autenticación, bootstrap y eventos, no los endpoints CRUD `/api/tables` o `/api/inventory` listados en versiones anteriores de este documento.

### Cómo activar la conexión real

1. Levantar Express en el puerto `4000` conectado a PostgreSQL y aplicar las migraciones pendientes.
2. Actualizar el `.env` del frontend:

```env
VITE_API_URL=http://localhost:4000/api
VITE_USE_MOCKS=false
```

3. Reiniciar Vite. Con `VITE_USE_MOCKS=false`, todos los módulos operativos usan el estado del backend.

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
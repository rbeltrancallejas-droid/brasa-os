# 🔥 Brasa-OS

Sistema POS (Punto de Venta) y de gestión operativa para restaurantes y bares. 
Sirve para controlar toda la operación diaria desde una sola plataforma: toma de pedidos en comedor, pantallas de cocina y barra (KDS), cobros en caja, cortes de turno, inventario y administración de personal.
El sistema cuenta con dos partes principales: una **aplicación web** para las terminales del restaurante y una **API en el backend** que guarda y sincroniza los datos en tiempo real entre todos los dispositivos.

---

## 🌐 Accesos y Evidencias en Producción

El proyecto está desplegado y funcionando en un servidor **AWS EC2**. También se puede ejecutar de forma local instalando sus dependencias (ver sección de instalación más abajo).

| Servicio | Descripción | Enlace |
| :--- | :--- | :--- |
| **Aplicación Web (Frontend)** | Sistema Brasa-OS en producción | `http://<IP_PUBLICA>` |
| **API Backend** | Comprobación de estado del servidor y BD | `http://<IP_PUBLICA>/api/health` |
| **Repositorio** | Código fuente (Frontend + Backend) | [GitHub - brasa-os](https://github.com/rbeltrancallejas-droid/brasa-os) |

### 🎥 Video Demostrativo

En el siguiente video se muestra el funcionamiento real de **Brasa-OS** en producción (inicio de sesión, módulos principales y sincronización entre Frontend, Backend y AWS):

* 🔗 **[Ver Video 1. Demostración general de Brasa-OS](AQUÍ_VA_TU_ENLACE_DE_DRIVE)**

---

## 🏗️ Arquitectura General

El sistema funciona conectando las terminales del restaurante con el servidor en la nube de la siguiente manera:

```text
[ Navegador / Terminales ]
            │
            ▼
  [ Nginx (Puerto 80) ] ───► Sirve la interfaz web (Frontend)
            │
            ├──► /api  ──► [ Backend (Node.js + Express :4000) ] ──► [ PostgreSQL (:5432) ]
            └──► /ws   ──► [ WebSocket (Sincronización en tiempo real) ]
```

Solo **Nginx** está expuesto a Internet. El Backend y la Base de Datos trabajan de forma interna para mantener el sistema seguro.

---

## 🧩 Módulos y Tecnologías

### 1. Frontend (Raíz del repositorio)
Es la interfaz visual que usan los meseros, cajeros, cocina y administradores.
* **Tecnologías:** React, TypeScript, Vite y Tailwind CSS.
* **¿Para qué funciona?** Permite gestionar mesas y comandas, ver pedidos en tiempo real en pantallas de cocina/barra (KDS), cobrar en caja, hacer cortes, controlar inventario y administrar al personal (`staff`).
* **Modo Demo:** Puede ejecutarse sin backend usando datos de prueba locales.

### 2. Backend (`brasa-os-backend/`)
Es el servidor encargado de la lógica de negocio, la seguridad y la comunicación entre dispositivos.
* **Tecnologías y dependencias:** Node.js (v20+), Express (API REST), WebSocket (`/ws`), JWT (autenticación) y PM2 (para mantenerlo activo en producción).
* **¿Para qué funciona?**
  * `/api/auth`: Inicio de sesión por PIN o correo y control de sesiones.
  * `/api/bootstrap`: Carga el estado inicial del restaurante al abrir la app.
  * `/api/events`: Guarda los cambios operativos (pedidos, cobros, inventario) en la base de datos.
  * `/api/health`: Verifica que el servidor y la base de datos estén funcionando.
  * `/ws`: Envía actualizaciones instantáneas a todas las pantallas conectadas.

### 3. Base de Datos (`brasa-os-backend/db/`)
* **Tecnología:** PostgreSQL.
* **¿Para qué funciona?** Almacena de forma permanente el personal, mesas, platillos, ingredientes, comandas, sesiones de caja y avisos. El esquema inicial está en `db/schema.sql` y los datos de prueba en `db/seed.js`.

### 4. Infraestructura (AWS EC2)
* **Tecnologías:** Instancia AWS EC2 con Debian 13, Nginx y PM2.
* **¿Para qué funciona?** Aloja el frontend compilado (`/var/www/brasaos`), ejecuta el backend en segundo plano (`brasa-api`) y administra la base de datos PostgreSQL de forma local dentro del servidor.

---

## 💻 Cómo Correr el Proyecto en Local

### Requisitos previos
* **Node.js** 20 LTS o superior y **npm** 10 o superior.
* **PostgreSQL** (solo si vas a correr el sistema completo con backend).
* **Git** para clonar el repositorio.

### Paso 1: Clonar el repositorio
```bash
git clone [https://github.com/rbeltrancallejas-droid/brasa-os.git](https://github.com/rbeltrancallejas-droid/brasa-os.git)
cd brasa-os
```

### Opción A: Modo Demo (solo Frontend, sin base de datos)
Ideal para probar la interfaz rápidamente con datos locales:
1. Instala las dependencias y crea el archivo `.env`:
   ```bash
   npm install
   cp .env.example .env
   ```
2. En el archivo `.env` de la raíz, asegúrate de tener:
   ```env
   VITE_USE_MOCKS=true
   ```
3. Inicia la aplicación:
   ```bash
   npm run dev
   ```
4. Abre en tu navegador: `http://localhost:5173`.

### Opción B: Modo Completo (Frontend + Backend + PostgreSQL)

1. **Crear la base de datos en PostgreSQL:**
   ```bash
   psql -U postgres -c "CREATE DATABASE brasaos;"
   ```

2. **Configurar e iniciar el Backend:**
   ```bash
   cd brasa-os-backend
   npm install
   cp .env.example .env
   ```
   Edita `brasa-os-backend/.env` con tus datos locales:
   ```env
   PORT=4000
   DATABASE_URL=postgres://postgres:tu_password@localhost:5432/brasaos
   JWT_SECRET=un_secreto_aleatorio_de_32_caracteres_o_mas
   CORS_ORIGIN=http://localhost:5173
   ```
   Crea las tablas, carga los datos de prueba e inicia el servidor:
   ```bash
   psql -U postgres -d brasaos -f db/schema.sql
   npm run seed
   npm run dev
   ```

3. **Configurar e iniciar el Frontend (en otra terminal, desde la raíz):**
   ```bash
   npm install
   cp .env.example .env
   ```
   Edita el `.env` de la raíz para conectarlo al backend:
   ```env
   VITE_API_URL=http://localhost:4000/api
   VITE_WS_URL=http://localhost:4000
   VITE_USE_MOCKS=false
   ```
   Inicia la interfaz:
   ```bash
   npm run dev
   ```

4. **Verificar que funciona:**
   * Interfaz web: `http://localhost:5173`
   * Estado de la API: `http://localhost:4000/api/health` (debe responder `OK`).

### 🔑 PINs de prueba (solo desarrollo)
Al ejecutar `npm run seed` se crean estos usuarios de demostración (*cambiar en producción*):

| Rol | PIN | Rol | PIN |
| :--- | :--- | :--- | :--- |
| **Administrador** | `1111` | **Barra** | `5555` |
| **Mesero** | `2222` | **Hostess** | `6666` |
| **Cajero** | `3333` | **Inventario** | `7777` |
| **Cocina** | `4444` | | |

---

## ☁️ Despliegue y Mantenimiento en AWS EC2

El sistema en producción corre en una instancia **AWS EC2 (Debian 13)** con **Nginx**, **PM2** y **PostgreSQL** (`brasa_os`):

* **Security Group:** Solo puerto `22` (SSH restringido al administrador) y puertos `80`/`443` (web). Los puertos `4000` (API) y `5432` (PostgreSQL) permanecen cerrados al exterior.
* **Variables de producción:**
  * Frontend (`.env`): `VITE_API_URL=/api`, `VITE_WS_URL=` (vacío) y `VITE_USE_MOCKS=false`.
  * Backend (`brasa-os-backend/.env`): `CORS_ORIGIN=http://<IP_PUBLICA>` (sin barra final ni puerto) y `DATABASE_URL` apuntando a `brasa_os`.
* **Publicación:** El frontend compilado (`npm run build`) se copia a `/var/www/brasaos/` y Nginx hace proxy de `/api/` y `/ws` hacia `127.0.0.1:4000`.

### Comandos útiles en el servidor
| Acción | Comando |
| :--- | :--- |
| Ver estado del backend | `pm2 status` |
| Ver logs del backend | `pm2 logs brasa-api` |
| Reiniciar backend | `pm2 restart brasa-api` |
| Validar y recargar Nginx | `sudo nginx -t && sudo systemctl reload nginx` |
| Verificar salud de la API | `curl localhost/api/health` |
| Actualizar frontend | `cd ~/brasa-os && npm run build && sudo rm -rf /var/www/brasaos/* && sudo cp -r dist/* /var/www/brasaos/` |

---

## 🔒 Seguridad y Protección de Credenciales

Por seguridad, **NUNCA** se suben al repositorio archivos `.pem`, `.key`, `.env` con datos reales, contraseñas ni tokens de AWS. Estos deben permanecer en `.gitignore`:

```gitignore
.env
*.pem
*.key
*.ppk
credentials.json
```

* La llave `.pem` solo vive en el equipo local autorizado. Para conectarse al servidor se asignan permisos y se usa SSH:
  ```bash
  chmod 400 llave.pem
  ssh -i llave.pem admin@<IP_PUBLICA>
  ```
* En producción se recomienda usar un `JWT_SECRET` propio (`openssl rand -hex 32`), cambiar los PINs de demostración y habilitar **HTTPS** con Certbot al asociar un dominio.

---

## 🛠️ Solución de Errores Comunes

* **502 Bad Gateway:** El backend está detenido. Revisa con `pm2 status` o `pm2 logs brasa-api`.
* **Error de CORS en el navegador:** Verifica que `CORS_ORIGIN` en `brasa-os-backend/.env` coincida exactamente con la URL del navegador (`http://<IP_PUBLICA>`) y reinicia con `pm2 restart brasa-api`.
* **Error `crypto.randomUUID is not a function` en HTTP:** El navegador restringe esta función fuera de HTTPS/`localhost`. Se resolvió agregando un fallback en `src/shared/uuid.ts`.
* **Error de permisos con `.pem`:** Ejecuta `chmod 400 llave.pem` antes de conectarte por SSH.

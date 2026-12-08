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

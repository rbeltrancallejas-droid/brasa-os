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

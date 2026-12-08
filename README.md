# 🔥 Brasa-OS
### Sistema POS y Plataforma de Gestión Operativa en Tiempo Real para Restaurantes y Bares

![React](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript%20%2B%20Vite-61DAFB?style=flat-square&logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express%20%2B%20WebSocket-339933?style=flat-square&logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Base%20de%20Datos-PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![AWS EC2](https://img.shields.io/badge/Nube-AWS%20EC2%20(Debian%2013)-FF9900?style=flat-square&logo=amazonaws&logoColor=white)

---

## 📖 Descripción General del Proyecto

**Brasa-OS** es un sistema integral de Punto de Venta (POS) y gestión operativa diseñado específicamente para responder a las necesidades diarias de restaurantes, cafeterías y bares. En muchos establecimientos gastronómicos, la operación suele fragmentarse entre comandas en papel, comunicación verbal hacia la cocina, cobros manuales y conteos aislados de almacén, lo que provoca retrasos en el servicio, pérdida de pedidos y diferencias en los cierres de caja. **Brasa-OS** resuelve esta problemática centralizando todo el flujo de trabajo en una sola plataforma digital sincronizada en tiempo real.

A través de una interfaz web adaptable a distintas terminales dentro del establecimiento —como tabletas para meseros, monitores para cocineros y bartenders, estación de recepción (hostess), computadora de caja y panel administrativo—, cada integrante del personal accede únicamente a las herramientas que corresponden a su puesto mediante un código PIN de identificación rápida. Cada acción registrada en una pantalla se procesa, valida y transmite de manera instantánea al resto de las áreas involucradas.

En cuanto a su **entorno de despliegue**, el proyecto fue llevado más allá del ambiente de desarrollo local para operar en un entorno real de producción en la nube utilizando **Amazon Web Services (AWS)**. La plataforma se encuentra alojada sobre una instancia virtual **AWS EC2** con el sistema operativo **Debian 13 (Linux)**. Dentro de este entorno en la nube conviven de manera coordinada un servidor web **Nginx** que recibe a los usuarios desde Internet, un servicio de aplicación en **Node.js** supervisado de forma continua mediante **PM2**, y un motor de base de datos relacional **PostgreSQL** protegido de forma interna. Gracias a esta infraestructura, múltiples dispositivos pueden conectarse simultáneamente desde cualquier navegador web y operar sobre información real, segura y persistente.

---

## 🌐 Accesos y Evidencias en Producción

El sistema se encuentra desplegado y activo en la nube de **AWS**. A continuación se presentan los enlaces directos para consultar la aplicación en producción, verificar el estado del servidor y revisar el código fuente completo:

| Servicio | Descripción | Enlace de Acceso |
| :--- | :--- | :--- |
| **Aplicación Web (Frontend)** | Interfaz operativa de Brasa-OS desplegada en AWS | `http://<IP_PUBLICA>` |
| **Estado del Servidor (API Health)** | Verificación en vivo de la API y conexión a base de datos | `http://<IP_PUBLICA>/api/health` |
| **Repositorio Oficial** | Código fuente completo de Frontend y Backend (rama `main`) | [GitHub - brasa-os](https://github.com/rbeltrancallejas-droid/brasa-os) |

### 🎥 Evidencia en Video

En esta sección se presenta la evidencia audiovisual del funcionamiento real de **Brasa-OS** desplegado en la nube. El video recorre desde el inicio de sesión por roles hasta la operación de comandas, pantallas de preparación, caja e inventario, demostrando que el Frontend, el Backend y los servicios en AWS trabajan integrados en tiempo real:

* 🔗 **[Ver Video 1. Demostración general de Brasa-OS en Producción](AQUÍ_VA_TU_ENLACE_DE_GOOGLE_DRIVE)**

---

## 📑 Tabla de Contenido

1. [Descripción General del Proyecto](#-descripción-general-del-proyecto)
2. [Accesos y Evidencias en Producción](#-accesos-y-evidencias-en-producción)
3. [Arquitectura General del Sistema](#️-arquitectura-general-del-sistema)
4. [Módulos y Tecnologías](#-módulos-y-tecnologías)
5. [Cómo Correr el Proyecto de Forma Local](#-cómo-correr-el-proyecto-de-forma-local)
6. [Despliegue en la Nube](#️-despliegue-en-la-nube)
7. [Solución de Errores Comunes](#️-solución-de-errores-comunes)
8. [Equipo de Desarrollo](#-equipo-de-desarrollo)

---

## 🏗️ Arquitectura General del Sistema

La arquitectura de **Brasa-OS** sigue un modelo **cliente-servidor desacoplado con sincronización en tiempo real**, diseñado para garantizar rapidez en la atención al cliente, integridad en las transacciones financieras y aislamiento de seguridad en la nube.

```text
   [ Terminales del Restaurante: Meseros, Cocina, Barra, Caja y Administración ]
                                        │
                            Conexión Web (Navegador)
                                        │
                                        ▼
 ┌────────────────────── Entorno en la Nube (AWS EC2) ──────────────────────┐
 │                                                                          │
 │   [ Servidor Web Nginx (Puerta de Enlace Única) ]                        │
 │       │                                      │                           │
 │       ├──► Entrega la Interfaz Visual        ├──► Canaliza Peticiones    │
 │       │    (Aplicación Frontend Compilada)   │    de Datos y Eventos     │
 │       │                                      ▼                           │
 │       │                   [ Servidor Backend (Node.js + Express) ]       │
 │       │                   (Supervisado 24/7 en segundo plano por PM2)    │
 │       │                     │                              │             │
 │       │            API REST (Operaciones)        WebSocket (Tiempo Real) │
 │       │                     │                              │             │
 │       │                     ▼                              ▼             │
 │       │         [ Base de Datos PostgreSQL ]     [ Aviso instantáneo a   │
 │       │         (Almacenamiento Protegido)        todas las pantallas ]  │
 │                                                                          │
 └──────────────────────────────────────────────────────────────────────────┘
```

### Desglose de las Capas Arquitectónicas

1. **Capa de Presentación (Frontend):**
   Construida como una Aplicación de Página Única (SPA, por sus siglas en inglés), se ejecuta directamente en el navegador web de cada estación del restaurante. En lugar de recargar toda la página cada vez que un usuario hace clic, el Frontend actualiza únicamente los elementos visuales que cambiaron (como el color de una mesa ocupada o una nueva orden en cocina). Además, cuenta con una capa de transporte inteligente capaz de trabajar conectada al servidor real o en un modo autónomo de demostración.

2. **Capa de Lógica de Negocio y Tiempo Real (Backend):**
   Es el núcleo operativo del sistema. Está dividida en dos canales complementarios:
   * **Canal transaccional (API REST):** Recibe solicitudes de inicio de sesión, verifica permisos mediante tokens firmados (JWT), entrega la fotografía inicial del restaurante al abrir el sistema y procesa eventos críticos (abrir mesas, agregar platillos, registrar pagos o descontar insumos).
   * **Canal de difusión instantánea (WebSockets):** Mantiene una línea abierta permanente con todas las terminales activas. En cuanto la API confirma que un cambio se guardó con éxito, este canal notifica de inmediato a todas las demás pantallas conectadas para que se actualicen sin intervención humana.

3. **Capa de Persistencia de Datos (Base de Datos Relacional):**
   Implementada en **PostgreSQL**, resguarda de manera estructurada la información del personal, distribución de mesas, catálogo de platillos, recetas, movimientos de inventario, sesiones de caja y bitácora operativa. Todas las modificaciones relevantes se ejecutan mediante transacciones seguras: si ocurre algún imprevisto a mitad de un registro, la base de datos revierte la operación incompleta para evitar datos corruptos o cuentas descuadradas.

4. **Capa de Infraestructura en la Nube (AWS EC2):**
   En producción, todos los componentes residen dentro de un servidor virtual Linux (Debian 13) en **Amazon Web Services**, protegido por un cortafuegos virtual (*Security Group*). En este esquema, **Nginx** actúa como el único punto de contacto hacia el exterior: recibe las visitas de los navegadores, les entrega la interfaz visual del sistema y redirige internamente las consultas de datos y mensajes en vivo hacia el Backend. De esta forma, ni el motor de Node.js ni la base de datos PostgreSQL quedan expuestos directamente a Internet, reduciendo drásticamente la superficie de riesgo ante accesos no autorizados.

### Flujo Completo de una Operación Real
Para dimensionar cómo colaboran estas capas, basta observar lo que ocurre cuando se toma una orden:
1. El **mesero** ingresa su PIN en una tableta, selecciona una mesa y confirma dos platillos y una bebida en el **Frontend**.
2. El navegador envía ese evento a través de Internet hacia el servidor en **AWS**, donde **Nginx** lo recibe y lo canaliza internamente hacia el **Backend**.
3. El **Backend** valida la sesión del mesero, abre una transacción en **PostgreSQL**, registra la comanda con sus extras y confirma el guardado.
4. En cuestión de milisegundos, el servidor emite un aviso por **WebSocket**: la pantalla de **Cocina** muestra los platillos a preparar, la pantalla de **Barra** muestra la bebida pendiente y la estación de **Caja** actualiza el saldo acumulado de esa mesa en vivo.

---

## 🧩 Módulos y Tecnologías

### Módulos Operativos del Sistema

* **Módulo de Recepción (Hostess) y Comedor:** Permite visualizar el mapa y estado actual de las mesas (libres, ocupadas, en espera de cuenta), asignar comensales, abrir cuentas nuevas, capturar comandas con notas especiales o ingredientes extra y dar seguimiento al progreso de cada pedido.
* **Estaciones KDS (Kitchen Display System) para Cocina y Barra:** Sustituye las tiras de papel impresas por monitores interactivos separados por área de preparación. Los cocineros y bartenders reciben los pedidos ordenados por prioridad y tiempo de espera, pudiendo marcar cada partida conforme pasa a preparación o queda lista para entregarse.
* **Módulo de Caja y Cortes de Turno:** Administra la apertura y cierre de sesiones de caja, el desglose de cuentas, el registro de cobros mediante distintos métodos de pago y la generación de cortes para auditar ingresos, entradas y salidas de efectivo por turno.
* **Módulo de Inventario y Compras:** Lleva el control de existencias de insumos e ingredientes, permitiendo registrar abastecimientos, monitorear niveles de stock y vincular el consumo operativo con los productos ofrecidos en el menú.
* **Módulo de Administración y Avisos:** Destinado a la gerencia para gestionar cuentas del personal (`staff`), asignar roles y códigos PIN de acceso, supervisar métricas generales de la jornada y emitir avisos internos visibles para el equipo de trabajo.

### Tecnologías y Herramientas Utilizadas

* **En el Frontend (Raíz del repositorio):**
  * **React y TypeScript:** Permiten construir interfaces modulares e interactivas con verificación estricta de tipos de datos, previniendo errores de programación antes de llegar a producción.
  * **Vite:** Herramienta moderna de desarrollo y empaquetado que agiliza la carga en entorno local y optimiza los archivos finales para que la aplicación cargue rápido en la nube.
  * **Tailwind CSS:** Sistema de diseño utilitario empleado para crear pantallas limpias, responsivas y legibles en monitores táctiles o pantallas a distancia como las de cocina.
* **En el Backend (`brasa-os-backend/`):**
  * **Node.js (v20 LTS / v22) y Express:** Entorno de ejecución y marco de trabajo encargados de gestionar las rutas de la API REST, validaciones de negocio y respuestas HTTP de forma ligera y veloz.
  * **WebSockets (`ws`):** Biblioteca dedicada a la comunicación bidireccional en tiempo real entre el servidor y múltiples terminales simultáneas.
  * **JSON Web Tokens (`jsonwebtoken`):** Mecanismo criptográfico para autenticar sesiones de usuario y asegurar que cada empleado solo pueda ejecutar acciones permitidas para su rol.
  * **Conector PostgreSQL (`pg`):** Gestiona el grupo de conexiones y las consultas parametrizadas hacia la base de datos, protegiendo al sistema contra inyecciones SQL.
* **En la Base de Datos y la Nube:**
  * **PostgreSQL:** Motor relacional robusto donde se estructura todo el modelo de datos (`db/schema.sql`), los catálogos iniciales (`db/seed.js`) y las migraciones incrementales (`db/migrations/`).
  * **AWS EC2, Debian 13, Nginx y PM2:** Conjunto de infraestructura en la nube encargado del cómputo virtual, el enrutamiento web seguro y la ejecución ininterrumpida del servidor en segundo plano.

### ¿Para qué funciona todo esto?
La combinación de estos módulos y tecnologías tiene un objetivo práctico muy concreto: **eliminar la fricción operativa dentro de un restaurante real**. Funciona para que la información viaje al instante desde el comedor hasta los fogones y la barra sin extravíos; para que el cajero siempre tenga la cuenta exacta lista al momento de cobrar; para que el encargado de almacén conozca qué insumos se están agotando; y para que el administrador cuente con trazabilidad completa de quién realizó cada movimiento y cuánto vendió el negocio en cualquier momento del día.

### ¿Cómo se integra todo?
Todas las piezas se integran como un solo organismo a través de contratos de comunicación bien definidos:
1. El **Frontend** centraliza todas las acciones del usuario mediante un servicio de transporte unificado que adjunta automáticamente la credencial de sesión activa.
2. Al iniciar la jornada, la interfaz consulta la ruta `/api/bootstrap` del **Backend**, la cual reúne desde **PostgreSQL** el estado completo del restaurante (mesas, menú, órdenes abiertas, caja e inventario) para dibujar la pantalla inicial sin demoras.
3. Cada nueva acción operativa se envía a `/api/events`; el **Backend** procesa la regla correspondiente, actualiza las tablas afectadas en **PostgreSQL** y dispara un mensaje por el canal `/ws` (**WebSocket**).
4. Todas las terminales conectadas escuchan permanentemente ese canal y actualizan su estado interno al instante. Finalmente, en el entorno de **AWS**, **Nginx** y **PM2** envuelven todo este ciclo garantizando que tanto la aplicación visual como la API permanezcan disponibles bajo una misma dirección web unificada.

---

## 💻 Cómo Correr el Proyecto de Forma Local

El repositorio contiene tanto el Frontend (ubicado en la carpeta raíz) como el Backend (ubicado dentro de la carpeta `brasa-os-backend/`). Esto permite descargar el proyecto en una computadora personal para estudiarlo, probarlo o desarrollar nuevas mejoras.

### Requisitos Previos
Antes de comenzar, asegúrate de contar con las siguientes herramientas instaladas en tu equipo:
* **Node.js (versión 20 LTS o superior) y npm (versión 10 o superior):** Necesarios para instalar las bibliotecas del proyecto, levantar el servidor local del Frontend y ejecutar el motor del Backend.
* **Git:** Indispensable para clonar el repositorio y descargar el código fuente completo desde GitHub.
* **PostgreSQL:** Requerido únicamente si deseas ejecutar el sistema en su **Modo Completo** con persistencia real en base de datos (no es obligatorio para el Modo Demo).

---

### Paso Inicial: Descargar (Clonar) el Repositorio

Abre una terminal (PowerShell en Windows, o Terminal en Linux/macOS), ubícate en la carpeta donde guardas tus proyectos y ejecuta los siguientes comandos para descargar el código e ingresar al directorio principal:

```bash
git clone [https://github.com/rbeltrancallejas-droid/brasa-os.git](https://github.com/rbeltrancallejas-droid/brasa-os.git)
cd brasa-os
```

Una vez dentro de `brasa-os`, puedes elegir entre dos formas de ejecución según lo que necesites probar: **Opción A (Modo Demo)** u **Opción B (Modo Completo)**.

---

### Opción A: Modo Demo (Solo Frontend, sin Base de Datos)

Esta modalidad está pensada para explorar de forma rápida toda la interfaz visual, las pantallas por rol y el flujo de trabajo sin necesidad de instalar PostgreSQL ni levantar el servidor Backend. En este modo, la aplicación utiliza datos simulados almacenados temporalmente en el propio navegador.

1. **Instalar las dependencias del Frontend:**
   Desde la carpeta raíz del proyecto (`brasa-os`), ejecuta el siguiente comando. Esto leerá el archivo `package.json` y descargará todas las librerías gráficas y de funcionamiento (como React, Vite y Tailwind CSS) dentro de la carpeta local `node_modules`:
   ```bash
   npm install
   ```

2. **Crear el archivo de configuración local (`.env`):**
   El proyecto incluye una plantilla llamada `.env.example`. Debes crear una copia llamada `.env` para definir cómo se comportará la interfaz en tu equipo:
   * En Linux o macOS:
     ```bash
     cp .env.example .env
     ```
   * En Windows (PowerShell):
     ```powershell
     Copy-Item .env.example .env
     ```

3. **Activar los datos simulados:**
   Abre el archivo `.env` recién creado con cualquier editor de texto (como VS Code o el Bloc de notas) y asegúrate de que la variable `VITE_USE_MOCKS` esté establecida en `true`. Esto le indica al sistema que no intente buscar un servidor externo y utilice sus datos internos de demostración:
   ```env
   VITE_USE_MOCKS=true
   ```

4. **Iniciar la aplicación web:**
   Ejecuta el servidor de desarrollo local con Vite:
   ```bash
   npm run dev
   ```
   En la consola aparecerá una dirección local, habitualmente `http://localhost:5173`. Ábrela en tu navegador web y podrás ingresar de inmediato utilizando cualquiera de los códigos PIN de prueba listados más abajo.

---

### Opción B: Modo Completo (Frontend + Backend + PostgreSQL)

Esta modalidad levanta la arquitectura real completa en tu computadora: interfaz web, servidor API REST, canal WebSocket en vivo y guardado permanente en PostgreSQL. Es ideal para probar cómo se sincronizan dos o más pestañas abiertas con distintos roles al mismo tiempo.

#### 1. Preparar la Base de Datos en PostgreSQL
Asegúrate de que el servicio de PostgreSQL esté activo en tu computadora y crea una base de datos vacía llamada `brasaos` (puedes hacerlo desde la herramienta visual **pgAdmin** o directamente desde la terminal):

```bash
psql -U postgres -c "CREATE DATABASE brasaos;"
```
*(Nota: Si el comando te solicita contraseña, ingresa la clave que definiste al instalar PostgreSQL en tu equipo).*

#### 2. Instalar y Configurar el Servidor Backend
Abre una terminal ubicada en la raíz del proyecto, entra a la carpeta del Backend, instala sus paquetes exclusivos (Express, conector de PostgreSQL, soporte JWT y WebSockets) y genera su propio archivo `.env` a partir de la plantilla:

* En Linux o macOS:
  ```bash
  cd brasa-os-backend
  npm install
  cp .env.example .env
  ```
* En Windows (PowerShell):
  ```powershell
  cd .\brasa-os-backend
  npm install
  Copy-Item .env.example .env
  ```

Abre el archivo `brasa-os-backend/.env` en tu editor y ajusta sus valores de conexión:

```env
PORT=4000
DATABASE_URL=postgres://postgres:tu_password@localhost:5432/brasaos
JWT_SECRET=escribe_aqui_una_clave_secreta_aleatoria_de_al_menos_32_caracteres
CORS_ORIGIN=http://localhost:5173
```

**¿Qué significa cada variable en el Backend?**
* `PORT`: Puerto local en el que escuchará el servidor Express (`4000`).
* `DATABASE_URL`: Cadena de conexión completa hacia tu base de datos local (reemplaza `tu_password` por tu contraseña real de PostgreSQL).
* `JWT_SECRET`: Frase secreta utilizada para firmar digitalmente las sesiones de inicio de sesión.
* `CORS_ORIGIN`: Indica qué dirección web tiene permiso de comunicarse con la API (en desarrollo local corresponde a la dirección de Vite: `http://localhost:5173`).

#### 3. Construir las Tablas y Cargar los Datos Iniciales
Aún dentro de la carpeta `brasa-os-backend`, ejecuta primero el archivo `schema.sql` para que PostgreSQL construya todas las tablas del restaurante, y enseguida corre el comando `seed` para poblar el sistema con empleados de ejemplo, mesas, platillos e insumos iniciales:

```bash
psql -U postgres -d brasaos -f db/schema.sql
npm run seed
```
*(Nota sobre migraciones: Si en lugar de una base nueva estuvieras actualizando una base antigua de una versión previa, en la carpeta `db/migrations/` se incluyen archivos numerados para actualizar tablas sin perder registros. En una instalación limpia desde cero no es necesario ejecutarlos porque `schema.sql` ya incluye la estructura completa más reciente).*

#### 4. Encender el Servidor Backend
En esa misma terminal (`brasa-os-backend`), arranca la API en modo desarrollo (usa `nodemon` para reiniciarse automáticamente si haces cambios en el código):

```bash
npm run dev
```
Deja esta ventana abierta. Puedes comprobar que el Backend y la base de datos responden correctamente visitando `http://localhost:4000/api/health` en tu navegador.

#### 5. Configurar y Encender el Frontend Conectado
Abre una **segunda terminal independiente** ubicada en la carpeta principal (raíz) del proyecto `brasa-os`. Instala las dependencias del Frontend (si no lo habías hecho antes) y crea su archivo `.env` de la raíz:

* En Linux o macOS:
  ```bash
  npm install
  cp .env.example .env
  ```
* En Windows (PowerShell):
  ```powershell
  npm install
  Copy-Item .env.example .env
  ```

Edita el archivo `.env` de la raíz con estos valores para indicarle a la interfaz que desactive los datos simulados y se conecte directamente a tu Backend local:

```env
VITE_API_URL=http://localhost:4000/api
VITE_WS_URL=http://localhost:4000
VITE_USE_MOCKS=false
```
*(Importante: Vite lee estas variables al momento de arrancar. Si modificas este archivo `.env` mientras el Frontend ya estaba encendido, detén el proceso con `Ctrl + C` y vuélvelo a iniciar).*

Inicia la interfaz web en esta segunda terminal:

```bash
npm run dev
```

#### 6. Verificación y Credenciales de Prueba Local
Mantén ambas terminales abiertas y entra desde tu navegador a `http://localhost:5173`. Al haber ejecutado `npm run seed`, cuentas con los siguientes perfiles listos para probar cada área del restaurante *(credenciales exclusivas para desarrollo local)*:

| Rol Operativo | PIN de Acceso | Permisos y Pantallas Principales |
| :--- | :---: | :--- |
| **Administrador** | `1111` | Acceso total, gestión de personal, métricas, avisos y configuración |
| **Mesero** | `2222` | Mapa de comedor, apertura de mesas y captura de comandas |
| **Cajero** | `3333` | Cobro de cuentas, sesiones de caja y cortes de turno |
| **Cocina** | `4444` | Pantalla KDS exclusiva para preparación de alimentos |
| **Barra** | `5555` | Pantalla KDS exclusiva para preparación de bebidas |
| **Hostess** | `6666` | Recepción de clientes y asignación de disponibilidad de mesas |
| **Inventario** | `7777` | Control de existencias, insumos y registro de compras |

---

## ☁️ Despliegue en la Nube

Para que **Brasa-OS** pudiera ser utilizado desde cualquier dispositivo conectado a Internet como un servicio real y continuo, el proyecto fue desplegado en la nube de **Amazon Web Services (AWS)**.

### Funcionamiento del Entorno en la Nube
El despliegue se construyó sobre un servidor virtual **AWS EC2** ejecutando **Debian 13**, al cual se le asoció una dirección IP pública fija (*Elastic IP*) para garantizar que el punto de acceso al restaurante no cambie aunque el servidor se reinicie por mantenimiento.

Dentro de esta infraestructura, el funcionamiento se organiza de forma limpia y segura:
1. **Puerta de enlace y entrega web:** La interfaz visual del Frontend se compila previamente en una versión optimizada de producción. El servidor web **Nginx** recibe todas las visitas que llegan desde Internet y entrega de inmediato la aplicación visual al navegador del usuario.
2. **Comunicación interna protegida:** Cuando el usuario inicia sesión o registra una comanda, el propio servidor web actúa como intermediario inteligente (*proxy inverso*), trasladando la solicitud de datos o la conexión en tiempo real directamente hacia el Backend dentro de la misma máquina virtual.
3. **Alta disponibilidad y aislamiento:** El Backend es administrado por **PM2**, un gestor que mantiene el servicio encendido las 24 horas del día y lo levanta de forma automática si ocurre algún reinicio del sistema operativo. Por su parte, las reglas del cortafuegos en la nube (*Security Group*) bloquean el acceso externo directo tanto al puerto interno del Backend como al motor de **PostgreSQL**, permitiendo únicamente el tráfico web estándar para los usuarios y el acceso administrativo cifrado (SSH) restringido al administrador.

### Importancia de Proteger las Credenciales Privadas mediante `.env` y Reglas de Seguridad
Uno de los pilares más críticos al desplegar una aplicación en la nube es el manejo responsable de la información sensible. En **Brasa-OS**, ninguna contraseña, llave criptográfica ni dirección privada se escribe directamente dentro del código fuente; en su lugar, toda configuración confidencial se administra exclusivamente a través de archivos de variables de entorno (`.env`) que residen únicamente dentro del servidor y en el equipo local de cada desarrollador.

**¿Por qué es fundamental cuidar este aspecto?**
* **Prevención de filtraciones y accesos intrusivos:** Si un archivo `.env` con contraseñas reales de PostgreSQL o llaves de acceso `.pem` de AWS se subiera por descuido a un repositorio en GitHub, cualquier tercero o programa automatizado en Internet podría extraer esas credenciales en minutos, tomar control del servidor en la nube o alterar la información financiera y operativa del restaurante.
* **Integridad de las sesiones de usuario:** El Backend utiliza una llave secreta (`JWT_SECRET`) guardada en su `.env` para firmar los permisos de sesión. Mantener esta clave oculta y generada de forma aleatoria evita que alguien externo pueda falsificar credenciales de administrador.
* **Portabilidad limpia entre entornos:** Separar la configuración en archivos `.env` permite que exactamente el mismo código fuente funcione tanto en la computadora de un desarrollador como en el servidor de AWS, cambiando únicamente las variables propias de cada entorno sin tocar la programación interna.

Para reforzar esta protección, el proyecto implementa una lista de exclusión en el archivo `.gitignore`, asegurando que Git ignore por completo cualquier archivo sensible antes de subir cambios al repositorio:

```gitignore
.env
*.pem
*.key
*.ppk
credentials.json
```

De igual manera, la llave privada `.pem` empleada para administrar remotamente la instancia de AWS se conserva únicamente en el equipo autorizado con permisos de lectura restringidos exclusivamente a su propietario, complementándose en producción con el reemplazo de los códigos PIN de prueba y la recomendación de habilitar cifrado **HTTPS** mediante certificado digital al vincular un nombre de dominio propio.

---

## 🛠️ Solución de Errores Comunes

Durante la configuración local o la puesta en marcha en un servidor en la nube pueden presentarse ciertos inconvenientes técnicos. A continuación se detallan los errores más frecuentes, la explicación de su causa raíz y los pasos para resolverlos:

### 1. Bloqueo de conexión por política CORS en el navegador
* **¿Qué ocurre?** La página web carga visualmente, pero al intentar iniciar sesión o consultar datos el navegador rechaza la petición mostrando en consola un bloqueo por políticas de *CORS (Cross-Origin Resource Sharing)*.
* **¿Por qué sucedió esto?** Por seguridad, el Backend solo acepta peticiones provenientes del origen exacto declarado en su variable `CORS_ORIGIN`. Este fallo aparece cuando existe una discrepancia entre lo que se escribe en la barra del navegador y lo configurado en el `.env` del Backend (por ejemplo, colocar la IP privada interna del servidor en lugar de la IP pública real, agregar una diagonal `/` sobrante al final de la dirección o mezclar `http` con `https`).
* **Solución:** Abrir el archivo `.env` del Backend, asegurarse de que `CORS_ORIGIN` coincida carácter por carácter con la dirección pública usada en el navegador (sin diagonal al final) y reiniciar el servicio del Backend para que tome el nuevo valor.

### 2. Error `502 Bad Gateway` al acceder al sistema en la nube
* **¿Qué ocurre?** Al entrar a la dirección pública o al intentar autenticar un PIN, el servidor web responde con un mensaje de error `502 Bad Gateway`.
* **¿Por qué sucedió esto?** Significa que el servidor web principal (Nginx) sí está encendido recibiendo al visitante, pero al intentar comunicarse internamente con el Backend de Node.js no obtuvo respuesta porque el proceso del Backend está detenido, sufrió un cierre inesperado o no pudo conectarse a PostgreSQL por una contraseña incorrecta en `DATABASE_URL`.
* **Solución:** Revisar el estado y los registros del proceso en segundo plano mediante el gestor PM2 (`pm2 status` y `pm2 logs`), corregir cualquier dato erróneo de conexión en el archivo `.env` del Backend si fuera necesario y reiniciar el servicio con `pm2 restart`.

### 3. Error al iniciar sesión en HTTP (`crypto.randomUUID is not a function`)
* **¿Qué ocurre?** Al acceder al sistema en la nube mediante una dirección IP pública sin certificado SSL (`http://...`), la pantalla carga bien pero arroja un error al presionar el botón de inicio de sesión.
* **¿Por qué sucedió esto?** Los navegadores modernos restringen ciertas funciones criptográficas nativas —como `crypto.randomUUID()`— exclusivamente a entornos considerados seguros (`localhost` durante el desarrollo o dominios cifrados con `https://`). Al navegar por `http://` sobre una IP pública directa, el navegador deshabilita esa función nativa y detiene el proceso de login.
* **Solución:** Se integró en el código compartido del Frontend una función auxiliar respaldada (*fallback* en `src/shared/uuid.ts`) capaz de generar identificadores únicos compatibles incluso sobre conexiones HTTP estándar. Como medida definitiva al asociar un dominio comercial, se habilita HTTPS con certificado gratuito mediante Certbot.

### 4. El Frontend en producción sigue buscando `localhost` tras editar el `.env`
* **¿Qué ocurre?** Aunque se modificó el archivo `.env` del Frontend en el servidor para apuntar a las rutas de producción, la aplicación publicada continúa intentando conectarse a `http://localhost:4000` y falla en dispositivos externos.
* **¿Por qué sucedió esto?** A diferencia del Backend (que lee su `.env` cada vez que arranca), la herramienta Vite incrusta los valores de las variables `VITE_*` directamente dentro de los archivos JavaScript finales en el momento exacto en que se ejecuta la compilación (`npm run build`). Si se edita el `.env` después de haber compilado, los archivos publicados conservan los valores viejos de desarrollo.
* **Solución:** Verificar y guardar primero los valores correctos de producción dentro del `.env` del Frontend, volver a ejecutar `npm run build` para regenerar el paquete compilado y actualizar los archivos publicados en el servidor web.

### 5. La compilación del Frontend se detiene abruptamente con el mensaje `Killed`
* **¿Qué ocurre?** Al ejecutar `npm run build` dentro de una instancia pequeña en la nube, el proceso se congela unos segundos y se cancela mostrando únicamente la palabra `Killed`.
* **¿Por qué sucedió esto?** Las instancias básicas en la nube suelen contar con memoria RAM ajustada (por ejemplo, 1 GB). Durante el empaquetado y verificación de tipos de TypeScript, el consumo temporal de memoria puede superar la RAM física libre y el sistema operativo Linux cierra el proceso para evitar colapsar.
* **Solución:** Habilitar un archivo de memoria de intercambio (*Swap*) de 2 GB en el sistema Linux para brindarle respaldo temporal a la memoria RAM y volver a ejecutar la compilación sin interrupciones.

### 6. Rechazo de llave `.pem` al conectarse por SSH (`UNPROTECTED PRIVATE KEY FILE`)
* **¿Qué ocurre?** Al intentar entrar desde la terminal al servidor de AWS usando la llave `.pem`, la conexión se cancela de inmediato indicando que los permisos de la llave son demasiado abiertos.
* **¿Por qué sucedió esto?** El protocolo SSH exige por seguridad que el archivo de llave privada solo pueda ser leído por el usuario propietario en la computadora local; si el archivo conserva permisos abiertos para otros perfiles del sistema operativo, SSH rehúsa utilizarla.
* **Solución:** Restringir los permisos del archivo ejecutando `chmod 400 tu-llave.pem` en la terminal local (o ajustando las propiedades de seguridad del archivo en Windows) y volver a realizar la conexión SSH.

### 7. Discrepancia en el nombre de la base de datos o reinicio accidental de registros
* **¿Qué ocurre?** El Backend indica que la base de datos o la tabla de usuarios no existe al arrancar, o bien se pierden platillos y empleados personalizados previamente.
* **¿Por qué sucedió esto?** Puede ocurrir por dos motivos: porque el nombre de la base creada en PostgreSQL (por ejemplo `brasa_os` vs `brasaos`) no coincide exactamente con el nombre escrito al final de la variable `DATABASE_URL`, o porque se volvió a ejecutar el comando `npm run seed` sobre una base que ya tenía información real capturada por el equipo.
* **Solución:** Confirmar que el nombre final en `DATABASE_URL` sea idéntico al nombre real de la base creada en PostgreSQL y ejecutar `npm run seed` únicamente una vez durante la instalación inicial (verificando antes la tabla `staff` para no sobrescribir datos existentes).

### 8. Pantalla en blanco o error `404` al recargar una ruta interna en el navegador
* **¿Qué ocurre?** Al navegar desde el menú principal todo funciona bien, pero si el usuario presiona "Recargar página" (`F5`) estando dentro de una sección específica, aparece un error `404 Not Found` del servidor web.
* **¿Por qué sucedió esto?** Como el Frontend en React es una Aplicación de Página Única (SPA), las rutas internas las maneja el navegador en memoria y no existen como carpetas físicas separadas en el disco del servidor.
* **Solución:** Asegurar que la configuración del servidor web (Nginx) incluya la regla de respaldo (`try_files`) hacia el archivo principal `index.html`, permitiendo que React tome el control y muestre la vista correcta al recargar.
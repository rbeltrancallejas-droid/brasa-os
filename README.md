# 🔥 Brasa-OS
### Sistema POS y plataforma de gestión operativa en tiempo real para restaurantes y bares
![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript%20%2B%20Vite-61DAFB?style=flat-square&logo=react&logoColor=black)
![Backend](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-339933?style=flat-square&logo=node.js&logoColor=white)
![WebSockets](https://img.shields.io/badge/Comunicación-WebSocket-010101?style=flat-square&logo=socketdotio&logoColor=white)
![Database](https://img.shields.io/badge/Base%20de%20datos-PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Cloud](https://img.shields.io/badge/Infraestructura-AWS%20EC2-FF9900?style=flat-square&logo=amazonaws&logoColor=white)
![OS](https://img.shields.io/badge/Servidor-Debian%2013-A81D33?style=flat-square&logo=debian&logoColor=white)

## 📑 Tabla de contenido
1. [Descripción general](#-descripción-general)
2. [Repositorio y accesos](#-repositorio-y-accesos)
3. [Arquitectura general del sistema](#-arquitectura-general-del-sistema)
4. [Módulos funcionales](#-módulos-funcionales)
5. [Tecnologías y herramientas](#-tecnologías-y-herramientas)
6. [Cómo ejecutar el proyecto localmente](#-cómo-ejecutar-el-proyecto-localmente)
   - [Requisitos previos](#requisitos-previos)
   - [Clonar el repositorio](#1-clonar-el-repositorio)
   - [Opción A: modo demostración](#2-opción-a-modo-demostración-solo-frontend)
   - [Opción B: modo completo](#3-opción-b-modo-completo-frontend-backend-y-postgresql)
7. [Variables de entorno](#-variables-de-entorno)
8. [Despliegue en la nube](#-despliegue-en-la-nube)
9. [Seguridad y protección de credenciales](#-seguridad-y-protección-de-credenciales)
10. [Solución de errores comunes](#-solución-de-errores-comunes)
11. [Equipo de desarrollo](#-equipo-de-desarrollo)

## 📖 Descripción general

**Brasa-OS** es un sistema de Punto de Venta (POS, por sus siglas en inglés) y gestión operativa diseñado para atender las actividades cotidianas de restaurantes, cafeterías y bares.

* **Propósito del sistema:** Integrar en una sola plataforma los procesos que normalmente se realizan en distintas áreas del establecimiento:
  * Recepción de clientes y administración de mesas.
  * Registro de pedidos (comandas).
  * Preparación de alimentos y bebidas.
  * Cobros, cortes de caja y control de inventario.
* **Problemática del trabajo manual:** En muchos negocios estas tareas se llevan con herramientas separadas o de forma manual (por ejemplo, el mesero anota la orden en papel y avisa verbalmente a cocina, caja         recupera los datos aparte para cobrar y el inventario se registra por separado). Esto suele provocar:
  * Pedidos extraviados y retrasos en la atención.
  * Duplicidad de información y falta de coordinación entre áreas.
  * Diferencias al revisar los ingresos o las existencias.
* **Solución digital centralizada:** Brasa-OS reduce estos problemas al registrar la información una sola vez para que todas las áreas involucradas la consulten al momento:
  * Cuando el mesero captura una comanda, cocina y barra la reciben sin depender de avisos manuales.
  * Caja consulta directamente el estado actualizado de las cuentas para realizar el cobro.
  * El área administrativa supervisa en todo momento la actividad del establecimiento.

### Una plataforma organizada por funciones

La aplicación adapta sus pantallas y herramientas según las responsabilidades de cada puesto de trabajo:

* **Interfaces por área:** Incluye vistas específicas para recepción y comedor, estaciones de preparación de cocina y barra, caja, control de inventario y panel administrativo.
* **Acceso rápido por perfil y PIN:** Cada integrante ingresa mediante su perfil de trabajo y un código PIN para utilizar únicamente las funciones de su rol (por ejemplo, la vista del mesero se enfoca en mesas y comandas, mientras que la de cocina muestra los pedidos por preparar).
* **Uso desde cualquier navegador web:** Puede abrirse desde tabletas, computadoras o monitores en distintas estaciones de trabajo conectándose al mismo sistema, sin necesidad de instalar o mantener aplicaciones independientes por área.

### Sincronización de la operación

Uno de los elementos centrales de Brasa-OS es la comunicación en tiempo real entre terminales:

* **API REST + WebSockets:** Combina una API REST para procesar las operaciones con WebSockets para enviar avisos inmediatos de cambios a todas las pantallas conectadas.
* **Guardado y aviso inmediato:** Al registrarse una operación, el Backend actualiza los datos en **PostgreSQL** y notifica automáticamente a las demás estaciones involucradas.
* **Actualización sin recargar la página:** Al confirmar una comanda, cocina visualiza de inmediato los alimentos pendientes y barra consulta las bebidas solicitadas, sin tener que actualizar manualmente el navegador.
* **Información compartida:** Los movimientos realizados en una terminal se reflejan en las demás de acuerdo con el flujo del sistema, manteniendo coordinadas a todas las áreas.

### Entorno de ejecución y despliegue

Brasa-OS no se limita a funcionar en una computadora de desarrollo; fue desplegado en un entorno real de producción en la nube donde colaboran los siguientes elementos:

* **Infraestructura en AWS:** Alojado en **Amazon Web Services (AWS)** sobre una instancia virtual **EC2** con sistema operativo **Debian 13**.
* **Servidor web (Nginx):** Recibe las conexiones de los usuarios, entrega los archivos del Frontend y actúa como intermediario para las solicitudes dirigidas al Backend.
* **Backend y continuidad (Node.js, Express y PM2):** Ejecuta la lógica de negocio con **Node.js y Express**, supervisado por **PM2** para mantener el servicio activo de forma continua.
* **Base de datos protegida (PostgreSQL):** Almacena la información operativa de forma persistente y resguardada internamente dentro del servidor.
* **Dirección fija (Elastic IP):** Cuenta con una IP pública fija para que el punto de acceso no cambie si el servidor se reinicia.
* **Seguridad de red:** Las reglas de seguridad de AWS controlan qué conexiones llegan a la instancia y evitan exponer los servicios internos directamente a Internet.
* **Operación integrada:** Permite que los dispositivos autorizados accedan desde un navegador a una fuente de datos centralizada, uniendo interfaz de usuario, procesamiento de operaciones, tiempo real y almacenamiento persistente en un mismo entorno de despliegue.

## 🌐 Repositorio y accesos
El proyecto se encuentra desplegado y activo en la nube de **Amazon Web Services (AWS)** bajo un único enlace general de acceso. Al ingresar a `http://18.191.147.87/` desde cualquier navegador, se carga la interfaz interactiva del sistema (**Frontend**) ya integrada en tiempo real con el servidor de lógica de negocio y la base de datos (**Backend**), permitiendo operar todos los módulos del restaurante directamente desde la nube.

| Recurso | Descripción | Acceso |
| --- | --- | --- |
| Repositorio oficial | Código fuente del proyecto | [GitHub - brasa-os](https://github.com/rbeltrancallejas-droid/brasa-os) |
| Aplicación web | Interfaz de Brasa-OS desplegada en AWS | `http://<IP_PUBLICA>` |
| Estado del servidor | Verificación de la API y de la conexión con la base de datos | `http://<IP_PUBLICA>/api/health` |

> **Importante:** reemplaza `<IP_PUBLICA>` por la dirección IP pública o Elastic IP asignada a la instancia EC2. No publiques direcciones, credenciales o datos de conexión que deban mantenerse privados.
### 🎥 Evidencia de funcionamiento
La siguiente evidencia permite observar el comportamiento de Brasa-OS en el entorno desplegado. La demostración contempla el acceso por perfiles y el uso de los principales módulos operativos. **Video 1. Demostración general de Brasa-OS en producción** [Ver demostración general de Brasa-OS](AQUÍ_VA_EL_ENLACE_DE_GOOGLE_DRIVE)

> Sustituye el enlace anterior por el enlace compartido de Google Drive. Configura el permiso de acceso como **“Cualquier persona con el enlace puede ver”** para que los revisores puedan consultar el video.

## 🏗️ Arquitectura general del sistema
Brasa-OS utiliza una arquitectura **cliente-servidor**, con separación entre la interfaz de usuario, la lógica de negocio y el almacenamiento de datos. Esta organización permite que distintas terminales utilicen el sistema al mismo tiempo, mientras que el Backend mantiene el control de las operaciones y la comunicación con PostgreSQL. En producción, los componentes se ejecutan dentro de una instancia EC2 con Debian 13. Nginx funciona como punto de entrada web: entrega la aplicación compilada al navegador y dirige las solicitudes de datos y las conexiones en tiempo real hacia el servicio de Node.js.
### Vista general de la arquitectura

```text
       TERMINALES DEL RESTAURANTE
  ┌──────────┬──────────┬──────────┬──────────┐
  │ Meseros  │  Cocina  │  Barra   │   Caja   │
  └──────────┴──────────┴──────────┴──────────┘
                  │
                  │ Navegador web
                  ▼
        INTERNET / CONEXIÓN WEB
                  │
                  ▼
  ┌─────────────────────────────────────────────┐
  │           AWS EC2 - DEBIAN 13               │
  │                                             │
  │                 NGINX                       │
  │          Punto de entrada web               │
  │                    │                        │
  │          ┌─────────┴──────────┐             │
  │          │                    │             │
  │          ▼                    ▼             │
  │    FRONTEND               BACKEND           │
  │  React + TypeScript     Node.js + Express   │
  │  Aplicación web         API REST + WebSocket│
  │                             │               │
  │                             ▼               │
  │                       PostgreSQL            │
  │                    Datos persistentes       │
  │                                             │
  │              PM2 supervisa                  │
  │             el proceso Backend              │
  └─────────────────────────────────────────────┘
```
El diagrama representa la distribución funcional de los componentes. Nginx recibe el tráfico web, el Frontend presenta las herramientas de trabajo, el Backend procesa las operaciones y PostgreSQL conserva la información. PM2 se encarga de supervisar el proceso de Node.js.
### 1. Capa de presentación: Frontend
El Frontend constituye la parte visual con la que interactúa el personal del restaurante. Está desarrollado con **React**, **TypeScript** y **Vite**, y se ejecuta en el navegador de cada terminal. Su responsabilidad es presentar la información, recibir las acciones del usuario y mostrar los cambios que llegan desde el servidor. Por ejemplo, permite consultar las mesas, capturar pedidos, revisar las cuentas o visualizar las órdenes pendientes de preparación, según el perfil que haya iniciado sesión. React permite organizar la interfaz mediante componentes reutilizables. TypeScript aporta comprobaciones de tipos durante el desarrollo, lo cual ayuda a detectar inconsistencias en los datos utilizados por las distintas pantallas. Vite proporciona el entorno de desarrollo y genera los archivos optimizados que se publican para su uso en producción. El Frontend no es el responsable de guardar de manera definitiva las operaciones del restaurante. Para ello se comunica con el Backend, que valida las solicitudes y trabaja con la base de datos. Esta separación ayuda a mantener las reglas de negocio fuera de la interfaz y permite que diferentes terminales utilicen la misma información.
### 2. Capa de comunicación: API REST y WebSocket
La comunicación entre el navegador y el Backend se realiza mediante dos mecanismos complementarios. **API REST** La API REST recibe solicitudes para consultar o modificar información. A través de ella se realizan operaciones como iniciar sesión, obtener la información inicial del restaurante, abrir una mesa, registrar una comanda, actualizar pedidos y procesar movimientos relacionados con caja o inventario. El Backend recibe cada solicitud, revisa que los datos sean válidos y aplica las reglas correspondientes antes de modificar la información persistente. Las rutas de la API se encuentran organizadas bajo el servicio del Backend; entre las rutas documentadas por el proyecto se encuentran `/api/bootstrap`, `/api/events` y `/api/health`. **WebSocket** WebSocket mantiene un canal de comunicación bidireccional entre el servidor y las terminales conectadas. A diferencia de una consulta tradicional que se realiza únicamente cuando el navegador solicita información, este canal permite que el servidor envíe avisos cuando ocurre un cambio relevante. Por ejemplo, después de registrar una orden, el Backend puede comunicar el evento a las pantallas de cocina y barra. Las terminales reciben el aviso y actualizan la información que muestran, sin que el personal tenga que recargar la página. Ambos mecanismos cumplen funciones distintas: la API REST procesa las operaciones y WebSocket distribuye las notificaciones de cambios. Su uso conjunto permite mantener coordinadas las distintas áreas del establecimiento.
### 3. Capa de lógica de negocio: Backend
El Backend es el componente encargado de procesar las operaciones del sistema. Está desarrollado con **Node.js** y **Express**, y concentra las rutas de comunicación, las validaciones y las reglas que determinan cómo debe actualizarse la información. Cuando recibe una petición del Frontend, el servidor comprueba la información necesaria, identifica la operación solicitada y realiza las consultas o modificaciones correspondientes en PostgreSQL. También gestiona la autenticación mediante tokens JWT y la comunicación con las terminales conectadas por WebSocket. El Backend mantiene separadas las responsabilidades de presentación y procesamiento. Esto significa que las reglas que determinan cómo se registra una cuenta o cómo se actualiza un pedido no dependen exclusivamente de lo que muestre el navegador. En el entorno de producción, el proceso de Node.js es supervisado mediante **PM2**. Esta herramienta permite consultar el estado del servicio y facilita su reinicio cuando el proceso se detiene. De esta manera, la ejecución del Backend no depende de mantener abierta una terminal interactiva.
### 4. Capa de persistencia: PostgreSQL
**PostgreSQL** es el motor relacional utilizado para almacenar la información del restaurante. Su función es conservar los datos para que las distintas terminales consulten una fuente centralizada y los cambios permanezcan disponibles después de cerrar o reiniciar el navegador. La base de datos contiene información relacionada con el personal, las mesas, el menú, las órdenes, los movimientos de inventario, las sesiones de caja y otros registros operativos definidos por el esquema del proyecto. El Backend se comunica con PostgreSQL mediante el conector `pg`. Las consultas se realizan desde el servidor, en lugar de permitir que cada navegador se conecte directamente a la base de datos. Además, las consultas parametrizadas ayudan a reducir el riesgo de inyección SQL. El proyecto incluye un archivo de estructura inicial (`db/schema.sql`), un proceso para cargar datos de ejemplo (`db/seed.js`) y una carpeta de migraciones (`db/migrations/`) para aplicar cambios incrementales al esquema cuando se actualiza una instalación existente.
### 5. Capa de infraestructura: AWS EC2 y Debian 13
El entorno de producción se encuentra alojado en una instancia virtual **Amazon EC2**. Esta instancia utiliza **Debian 13**, una distribución Linux sobre la cual se ejecutan los servicios necesarios para el funcionamiento de la aplicación. En el servidor se encuentran el servidor web Nginx, la aplicación compilada del Frontend, el Backend de Node.js y PostgreSQL. Nginx recibe las conexiones externas y distribuye las solicitudes hacia el componente correspondiente. De esta manera, los usuarios acceden a una dirección web unificada, sin tener que conectarse por separado a cada servicio. La instancia utiliza una **Elastic IP** para mantener una dirección pública fija. Por otra parte, las reglas de seguridad de AWS controlan los accesos permitidos al servidor. Los servicios internos, como el Backend y PostgreSQL, no necesitan estar expuestos directamente a Internet para que la aplicación funcione. PM2 supervisa la ejecución del Backend y permite administrarlo como un proceso de servicio. Nginx y PM2 cumplen funciones diferentes: el primero recibe y dirige las conexiones web; el segundo mantiene bajo supervisión el proceso de Node.js. En la arquitectura descrita, el Frontend compilado también se entrega desde Nginx dentro de la instancia EC2. Por lo tanto, el despliegue documentado no separa el alojamiento del Frontend en un servicio S3.
### Flujo de una operación: registro de una comanda
El siguiente ejemplo muestra cómo colaboran las distintas capas cuando un mesero registra una orden:
1. El mesero inicia sesión desde una tableta utilizando su código PIN y selecciona una mesa disponible.
2. Desde el Frontend, agrega los alimentos y bebidas solicitados por los clientes y confirma la comanda.
3. El navegador envía la operación al servidor de Brasa-OS a través de la conexión web.
4. Nginx recibe la solicitud y la dirige hacia el Backend de Node.js.
5. El Backend verifica la sesión y procesa la operación de acuerdo con las reglas del sistema.
6. La información de la comanda se registra en PostgreSQL para conservarla.
7. Una vez procesado el cambio, el servidor emite una notificación mediante WebSocket.
8. Las terminales correspondientes reciben el evento: cocina visualiza los alimentos pendientes y barra recibe las bebidas que debe preparar.
9. Las pantallas actualizan la información para que el personal pueda continuar con el proceso de atención.
Este flujo evita que cada área tenga que volver a capturar la misma orden. La información se procesa desde un punto central y se comunica a las terminales involucradas.

---
## 🧩 Módulos funcionales
Brasa-OS reúne distintas áreas de trabajo en una misma plataforma. Cada módulo responde a una parte del flujo operativo del restaurante y utiliza la información compartida por el Backend y la base de datos.
### 1. Recepción (Hostess) y administración del comedor
Este módulo está orientado al personal que recibe a los clientes y organiza la ocupación del establecimiento. Permite consultar la distribución y disponibilidad de las mesas, identificar cuáles se encuentran libres u ocupadas y apoyar la asignación de comensales. También facilita el seguimiento de la operación del comedor y la apertura de cuentas para iniciar el servicio. Su función es mantener visible el estado de las mesas y facilitar la coordinación entre recepción y el personal de servicio.
### 2. Meseros y gestión de comandas
El módulo de meseros permite trabajar con las mesas asignadas, consultar el menú y registrar los productos solicitados por los clientes. Al capturar una comanda, el personal puede indicar los platillos, bebidas, cantidades y notas especiales disponibles en el flujo del sistema. La información se envía al Backend para su procesamiento y después se comunica a las estaciones de preparación correspondientes. Este módulo ayuda a reducir la dependencia de comandas en papel y permite que el pedido quede registrado en el sistema desde el momento en que se captura.
### 3. Cocina y barra: estaciones KDS
Las estaciones KDS (*Kitchen Display System*) funcionan como pantallas de seguimiento para las áreas de preparación. En lugar de depender exclusivamente de notas impresas o de la comunicación verbal, el personal puede consultar desde su monitor los pedidos que deben preparar. Cocina recibe los productos correspondientes a alimentos y barra visualiza las bebidas solicitadas. El personal puede utilizar la pantalla para dar seguimiento al estado de las partidas, por ejemplo, identificar órdenes pendientes, órdenes en preparación y productos listos para su entrega, de acuerdo con las opciones disponibles en el sistema. La separación por áreas ayuda a que cada estación visualice la información que necesita y disminuye la confusión entre los pedidos de cocina y los de barra.
### 4. Caja y cortes de turno
El módulo de caja concentra las operaciones relacionadas con el cobro y el control de las sesiones de trabajo. Permite gestionar la apertura y el cierre de sesiones de caja, consultar las cuentas pendientes y registrar los pagos correspondientes. También contempla la generación de cortes para revisar los movimientos de un turno, así como las entradas y salidas de efectivo que se registran en la operación. Su objetivo es facilitar la revisión de los ingresos y mantener un registro de las operaciones realizadas durante cada sesión.
### 5. Inventario y compras
El módulo de inventario permite llevar un control de las existencias de ingredientes e insumos utilizados por el establecimiento. Desde esta área se pueden consultar los productos registrados, supervisar sus niveles de existencia y registrar abastecimientos o compras. La información puede relacionarse con los productos ofrecidos en el menú para apoyar el seguimiento del consumo operativo. Contar con estos datos en la misma plataforma permite que el personal responsable tenga una referencia del estado del almacén sin depender de registros separados.
### 6. Administración de personal y avisos
El módulo administrativo está destinado a la gestión general del sistema y del personal. Permite administrar las cuentas del equipo de trabajo, gestionar roles y códigos PIN de acceso y consultar información general de la operación. También contempla la publicación de avisos internos para comunicar información al personal desde la misma plataforma. La administración por perfiles permite organizar las funciones disponibles para cada puesto y mantener un acceso diferenciado a las distintas áreas.
### ¿Para qué funciona todo esto?
La finalidad de integrar estos módulos es que las áreas del restaurante puedan trabajar sobre un flujo operativo compartido. La información capturada en el comedor puede llegar a cocina y barra; caja puede consultar las cuentas registradas; inventario puede mantener el control de insumos y administración puede gestionar al personal. En conjunto, estos módulos buscan:
- Disminuir la pérdida de información ocasionada por comandas manuales o comunicación verbal.
- Mantener coordinadas las áreas de recepción, comedor, cocina, barra y caja.
- Facilitar el seguimiento de pedidos desde su captura hasta su preparación.
- Centralizar los datos de cuentas, movimientos e inventario.
- Mantener un registro organizado de las actividades realizadas por el personal.
- Proporcionar una plataforma común para operar desde diferentes dispositivos.
### ¿Cómo se integran los módulos?
Los módulos no funcionan como aplicaciones independientes. Todos utilizan el mismo Backend y la misma base de datos, por lo que comparten la información necesaria para realizar sus actividades. La integración sigue este flujo general:
1. El usuario ingresa al sistema desde la interfaz correspondiente a su perfil.
2. El Frontend consulta al Backend la información que necesita para mostrar su pantalla.
3. Cuando el usuario realiza una acción, el Frontend envía la solicitud a la API REST.
4. El Backend valida y procesa la operación, y consulta o modifica los registros de PostgreSQL.
5. Una vez completado el cambio, el servidor puede emitir un evento mediante WebSocket.
6. Las terminales conectadas reciben la notificación y actualizan la información relacionada con el evento.
7. Los demás módulos pueden consultar el estado actualizado mediante las operaciones disponibles en el sistema.
Por ejemplo, una comanda registrada por un mesero puede reflejarse en las estaciones KDS de cocina y barra. Cuando el proceso de atención continúa, caja puede consultar la cuenta correspondiente y registrar el cobro.

---
## 🧰 Tecnologías y herramientas
Las tecnologías de Brasa-OS se distribuyen de acuerdo con la responsabilidad de cada componente: presentación, procesamiento, almacenamiento e infraestructura.
### Frontend

| Tecnología | Uso dentro del proyecto |
| --- | --- |
| React | Construcción de las pantallas y componentes de la interfaz web. |
| TypeScript | Definición y comprobación de tipos para organizar los datos y reducir errores durante el desarrollo. |
| Vite | Ejecución del entorno local y generación de los archivos optimizados para producción. |
| Tailwind CSS | Aplicación de estilos y construcción de interfaces adaptables a diferentes tamaños de pantalla. |
El Frontend se encuentra en la raíz del repositorio. Su función consiste en mostrar las herramientas de cada perfil, recibir las acciones del usuario y comunicarse con los servicios del Backend.
### Backend

| Tecnología | Uso dentro del proyecto |
| --- | --- |
| Node.js | Entorno de ejecución del código JavaScript del servidor. |
| Express | Organización de las rutas HTTP y de la API REST. |
| WebSocket (`ws`) | Comunicación bidireccional y notificaciones en tiempo real entre el servidor y las terminales. |
| JSON Web Token (`jsonwebtoken`) | Generación y validación de tokens utilizados en la autenticación. |
| PostgreSQL (`pg`) | Conexión del servidor con la base de datos y ejecución de consultas. |
| Nodemon | Reinicio automático del servidor durante el desarrollo, cuando se detectan cambios en los archivos. |
El Backend se encuentra en la carpeta `brasa-os-backend/`. Ahí se concentra el código que procesa las operaciones, valida las solicitudes y mantiene la comunicación con la base de datos.
### Base de datos

| Elemento | Función |
| --- | --- |
| PostgreSQL | Almacenamiento relacional de la información operativa. |
| `db/schema.sql` | Definición de la estructura inicial de la base de datos. |
| `db/seed.js` | Carga de datos iniciales o de demostración para preparar una instalación nueva. |
| `db/migrations/` | Archivos para aplicar cambios incrementales al esquema de una base existente. |
PostgreSQL permite mantener la información en un único lugar y relacionar los registros que utilizan los distintos módulos. El Backend es el componente que accede a la base de datos; los navegadores no se conectan directamente a ella.
### Infraestructura y despliegue

| Tecnología o servicio | Función |
| --- | --- |
| Amazon Web Services (AWS) | Plataforma de nube donde se ejecuta el entorno de producción. |
| Amazon EC2 | Servidor virtual que aloja los componentes de la aplicación. |
| Debian 13 | Sistema operativo Linux de la instancia EC2. |
| Nginx | Servidor web que entrega el Frontend y dirige las solicitudes hacia el Backend. |
| PM2 | Supervisión y administración del proceso de Node.js. |
| Elastic IP | Dirección pública fija asociada a la instancia EC2. |
| Security Groups | Reglas de red que controlan las conexiones permitidas hacia el servidor. |
### ¿Cómo colaboran estas tecnologías?
Cada tecnología cumple una función dentro de un mismo recorrido. React presenta la interfaz; TypeScript ayuda a mantener organizados los datos utilizados por ella; Vite prepara la aplicación para desarrollo y producción. Cuando una persona realiza una operación, el Frontend se comunica con Express mediante la API REST. Node.js ejecuta las reglas del Backend y utiliza `pg` para consultar o actualizar PostgreSQL. Si el cambio debe comunicarse a otras pantallas, el servidor utiliza WebSocket para emitir el evento. Finalmente, en producción, Nginx recibe el tráfico web y PM2 mantiene supervisado el proceso del Backend dentro de la instancia EC2. La combinación permite que los usuarios trabajen desde distintos dispositivos sin instalar una aplicación independiente en cada uno y que la información se gestione desde una infraestructura centralizada.

---
## 💻 Cómo ejecutar el proyecto 
El repositorio incluye el Frontend en la carpeta raíz y el Backend dentro de `brasa-os-backend/`. Por ello, cada parte cuenta con sus propias dependencias y su propio archivo de configuración. Existen dos formas de ejecutar Brasa-OS en una computadora:
- **Modo demostración:** permite abrir la interfaz y explorar las pantallas utilizando datos simulados, sin levantar el Backend ni configurar PostgreSQL.
- **Modo completo:** ejecuta el Frontend, el Backend y PostgreSQL para probar el funcionamiento integrado y la persistencia real de la información.
Se recomienda utilizar el modo demostración cuando únicamente se necesita revisar la interfaz. Para probar el registro de operaciones, la comunicación entre terminales y el almacenamiento de datos, se debe utilizar el modo completo.
### Requisitos previos
Antes de comenzar, instala las siguientes herramientas:

| Herramienta | Requisito | Motivo |
| --- | --- | --- |
| Node.js | Versión 20 LTS o 22 | Ejecutar el Frontend y el Backend. |
| npm | Versión 10 o superior | Instalar y administrar las dependencias. |
| Git | Versión reciente | Descargar el repositorio y obtener sus actualizaciones. |
| PostgreSQL | Instalación local | Necesario únicamente para el modo completo. |
| Editor de código | Recomendado: Visual Studio Code | Modificar los archivos de configuración y revisar el código. |
Puedes comprobar las versiones instaladas desde una terminal:

```bash
node --version
npm --version
git --version
```
Si vas a utilizar el modo completo, también verifica que PostgreSQL esté instalado y que puedas acceder a él con el usuario administrador configurado en tu equipo.
### 1. Clonar el repositorio
Primero, abre una terminal. En Windows puedes utilizar PowerShell o Git Bash; en Linux y macOS puedes utilizar la aplicación Terminal. Ubícate en la carpeta en la que guardas tus proyectos. Después, ejecuta el siguiente comando para descargar el repositorio:

```bash
git clone https://github.com/rbeltrancallejas-droid/brasa-os.git
```
Cuando termine la descarga, entra a la carpeta del proyecto:

```bash
cd brasa-os
```
La carpeta principal contiene los archivos del Frontend y la carpeta del Backend. Desde aquí puedes elegir el modo de ejecución que necesites.

---
### 2. Opción A: modo demostración (solo Frontend)
El modo demostración está pensado para revisar la interfaz de Brasa-OS sin configurar una base de datos ni iniciar el servidor Backend. En esta modalidad, el Frontend utiliza datos simulados mediante el mecanismo de demostración del proyecto. Esta opción es útil para conocer la distribución de las pantallas, revisar los módulos y probar la navegación entre los distintos perfiles. Los cambios realizados con datos simulados no deben considerarse información persistente de una instalación real.
#### Paso 1. Instalar las dependencias del Frontend
Asegúrate de encontrarte en la carpeta raíz del proyecto, es decir, dentro de `brasa-os/`. Ejecuta:

```bash
npm install
```
Este comando lee el archivo `package.json` y descarga las bibliotecas que necesita el Frontend. Los paquetes se almacenan en la carpeta `node_modules/`. La instalación puede tardar dependiendo de la velocidad de conexión y de los paquetes que deban descargarse. Espera a que npm termine y revisa que no se haya mostrado un error que interrumpa el proceso.
#### Paso 2. Crear el archivo de configuración
El proyecto incluye un archivo de ejemplo llamado `.env.example`. Este archivo sirve como plantilla para crear la configuración local. En Linux o macOS, ejecuta:

```bash
cp .env.example .env
```
En Windows PowerShell, utiliza:

```powershell
Copy-Item .env.example .env
```
El archivo `.env` se debe crear en la raíz del proyecto, al mismo nivel que el `package.json` del Frontend. Si el archivo `.env` ya existe, no es necesario reemplazarlo sin revisar su contenido. Comprueba primero que tenga la configuración adecuada para el modo que vas a utilizar.
#### Paso 3. Activar el modo de demostración
Abre el archivo `.env` de la raíz con tu editor de texto y localiza la variable `VITE_USE_MOCKS`. Establece su valor en `true`:

```env
VITE_USE_MOCKS=true
```
Esta configuración indica al Frontend que debe utilizar los datos simulados en lugar de intentar operar contra el Backend local. Si el archivo contiene otras variables de configuración, consérvalas y modifica únicamente las que correspondan al modo de ejecución.
#### Paso 4. Iniciar el Frontend
Una vez instaladas las dependencias y configurado el modo de demostración, ejecuta:

```bash
npm run dev
```
Vite iniciará el servidor de desarrollo. En la terminal aparecerá una dirección local, normalmente:

```text
http://localhost:5173
```
Abre esa dirección en el navegador. Si la configuración es correcta, se mostrará la interfaz de Brasa-OS. Mantén abierta la terminal mientras utilices la aplicación. El servidor de desarrollo deja de funcionar cuando se detiene el proceso; para hacerlo, vuelve a la terminal y presiona `Ctrl + C`.
#### Paso 5. Acceder a los perfiles de demostración
El modo demostración está pensado para explorar la interfaz. Si el proyecto presenta los PIN de prueba incluidos en los datos de demostración, puedes utilizarlos para ingresar a los perfiles correspondientes. Consulta la tabla de credenciales de desarrollo incluida en la sección del modo completo. Estos códigos son únicamente de prueba y no deben utilizarse como credenciales de producción.

---
### 3. Opción B: modo completo (Frontend, Backend y PostgreSQL)
El modo completo permite ejecutar los componentes principales de Brasa-OS en una computadora local. A diferencia del modo demostración, esta configuración utiliza un servidor Node.js, una base de datos PostgreSQL y el canal WebSocket para sincronizar las terminales conectadas. Esta modalidad es adecuada para probar el flujo completo de una operación y comprobar cómo se actualiza la información cuando se utilizan varias pestañas o dispositivos dentro de la misma red. Para que funcione correctamente, es necesario preparar primero la base de datos, después configurar e iniciar el Backend y, finalmente, conectar el Frontend con el servidor local.
#### Paso 1. Preparar PostgreSQL
Verifica que PostgreSQL esté instalado y que su servicio se encuentre iniciado. Crea una base de datos vacía con el nombre `brasaos`. Puedes hacerlo desde pgAdmin o desde la terminal utilizando:

```bash
psql -U postgres -c "CREATE DATABASE brasaos;"
```
El comando solicita la contraseña del usuario `postgres` si tu instalación está configurada para requerirla. Introduce la contraseña que definiste al instalar PostgreSQL. Si utilizas pgAdmin, puedes realizar el mismo procedimiento desde la opción de creación de bases de datos. Es importante escribir el nombre exactamente como se muestra:

```text
brasaos
```
El nombre debe coincidir con el que se configure posteriormente en `DATABASE_URL`. Si se crea una base con un nombre diferente, el Backend no podrá conectarse utilizando la configuración de ejemplo de este README.
#### Paso 2. Entrar a la carpeta del Backend
Abre una terminal en la carpeta raíz del proyecto y accede al directorio del Backend:

```bash
cd brasa-os-backend
```
Si ya te encuentras dentro de `brasa-os/`, basta con ejecutar el comando anterior. La terminal debe quedar ubicada en:

```text
brasa-os/brasa-os-backend/
```
En esta carpeta se encuentran el código del servidor, sus dependencias y los archivos de configuración relacionados con PostgreSQL.
#### Paso 3. Instalar las dependencias del Backend
Ejecuta:

```bash
npm install
```
npm descargará los paquetes definidos por el Backend, entre ellos los necesarios para Express, la conexión con PostgreSQL, la autenticación y la comunicación WebSocket. Es importante ejecutar este comando dentro de `brasa-os-backend/`, ya que el Backend cuenta con su propio archivo `package.json`. Espera a que la instalación termine antes de continuar. Si npm muestra un error, revisa el mensaje y confirma que Node.js y npm estén instalados correctamente.
#### Paso 4. Crear el archivo `.env` del Backend
El Backend necesita conocer el puerto en el que debe iniciar, los datos de conexión a PostgreSQL y la configuración de autenticación y comunicación con el Frontend. Crea el archivo a partir de la plantilla incluida en el Backend. En Linux o macOS:

```bash
cp .env.example .env
```
En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```
Abre `brasa-os-backend/.env` y revisa sus variables. La configuración local de referencia es:

```env
PORT=4000
DATABASE_URL=postgres://postgres:tu_password@localhost:5432/brasaos
JWT_SECRET=escribe_aqui_una_clave_secreta_aleatoria_de_al_menos_32_caracteres
CORS_ORIGIN=http://localhost:5173
```
Modifica `tu_password` para que corresponda con la contraseña real de tu usuario de PostgreSQL. La variable `JWT_SECRET` también debe sustituirse por una cadena aleatoria propia para tu entorno local. No utilices literalmente los valores de ejemplo en un entorno de producción. Tampoco compartas el contenido de este archivo ni lo subas al repositorio.
#### Paso 5. Comprender la configuración del Backend
Las variables del archivo `.env` determinan cómo se inicia y con qué servicios se comunica el servidor.

| Variable | Función | Valor local de referencia |
| --- | --- | --- |
| `PORT` | Puerto en el que escucha el servidor Express. | `4000` |
| `DATABASE_URL` | Dirección de conexión a la base de datos PostgreSQL. | `postgres://postgres:tu_password@localhost:5432/brasaos` |
| `JWT_SECRET` | Clave privada utilizada para firmar y validar los tokens de sesión. | Una cadena aleatoria propia. |
| `CORS_ORIGIN` | Origen del Frontend autorizado para comunicarse con el Backend. | `http://localhost:5173` |
Revisa especialmente `DATABASE_URL`, porque debe apuntar al servidor PostgreSQL que tienes instalado, utilizar el puerto correcto y contener el nombre exacto de la base de datos creada. También revisa `CORS_ORIGIN`. En el entorno local debe coincidir con la dirección desde la que abrirás el Frontend. Si utilizas un puerto distinto al habitual de Vite, tendrás que reflejarlo en esta variable.
#### Paso 6. Crear las tablas de la base de datos
Antes de iniciar el Backend, es necesario construir la estructura de la base de datos. Desde la terminal ubicada en `brasa-os-backend/`, ejecuta:

```bash
psql -U postgres -d brasaos -f db/schema.sql
```
Este comando utiliza el usuario `postgres`, selecciona la base de datos `brasaos` y ejecuta el archivo `db/schema.sql`. El archivo contiene las instrucciones necesarias para crear la estructura inicial que requiere el sistema. Si PostgreSQL solicita una contraseña, introduce la correspondiente al usuario indicado en el comando. Cuando termine, revisa que no se hayan presentado errores y que las tablas se hayan creado en la base de datos.
#### Paso 7. Cargar los datos iniciales
Después de crear la estructura, ejecuta el proceso de carga inicial:

```bash
npm run seed
```
Este proceso utiliza el script de inicialización del proyecto para registrar datos de ejemplo, como empleados, mesas, platillos e insumos necesarios para probar los módulos. **Precaución:** ejecuta `npm run seed` durante la preparación inicial de una base nueva. No lo ejecutes repetidamente sobre una base que ya contiene información personalizada o datos de trabajo, porque el efecto dependerá de cómo esté implementado el script de carga. Si estás actualizando una instalación que ya tenía información, revisa primero las migraciones disponibles en `db/migrations/` y el procedimiento correspondiente antes de ejecutar scripts de inicialización.
#### Paso 8. Iniciar el Backend
Una vez configurada la base de datos, inicia el servidor desde la carpeta `brasa-os-backend/`:

```bash
npm run dev
```
Este comando inicia el Backend en modo desarrollo. El proyecto utiliza Nodemon para reiniciar el proceso cuando detecta cambios en los archivos, lo que facilita el trabajo durante la programación. No cierres esta terminal mientras estés probando el sistema. El servidor debe permanecer activo para atender las solicitudes que envíe el Frontend. Para comprobar que el servicio responde, abre otra pestaña del navegador y visita:

```text
http://localhost:4000/api/health
```
La ruta de estado permite verificar la respuesta de la API y la conexión con PostgreSQL. Si no obtienes una respuesta correcta, revisa primero los mensajes que aparecen en la terminal del Backend.
#### Paso 9. Abrir una segunda terminal para el Frontend
El Frontend y el Backend se ejecutan como procesos independientes. Por esta razón, deja abierta la terminal del Backend y abre una segunda terminal. Ubícate en la carpeta raíz del proyecto (`brasa-os/`). Si la segunda terminal se abrió desde `brasa-os-backend/`, regresa un nivel:

```bash
cd ..
```
Comprueba que te encuentras dentro de `brasa-os/`, donde está el `package.json` del Frontend. Instala las dependencias del Frontend si todavía no lo has hecho:

```bash
npm install
```
Este paso instala los paquetes necesarios para que Vite pueda iniciar la interfaz y para que React pueda construir las pantallas de la aplicación.
#### Paso 10. Crear y configurar el `.env` del Frontend
Al igual que el Backend, el Frontend utiliza un archivo de variables de entorno. Este archivo debe estar en la raíz del proyecto, no dentro de `brasa-os-backend/`. En Linux o macOS:

```bash
cp .env.example .env
```
En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```
Abre el `.env` de la raíz y establece la configuración necesaria para conectarse al Backend local:

```env
VITE_API_URL=http://localhost:4000/api
VITE_WS_URL=http://localhost:4000
VITE_USE_MOCKS=false
```
Estas variables indican al Frontend que debe utilizar la API local, conectarse al servicio WebSocket del Backend y desactivar el uso de datos simulados. Es importante que `VITE_USE_MOCKS` esté establecido en `false`. Si permanece en `true`, el Frontend continuará utilizando el modo de demostración en lugar de trabajar con la base de datos real.
#### Paso 11. Iniciar el Frontend
Desde la terminal que se encuentra en la raíz del proyecto, ejecuta:

```bash
npm run dev
```
Vite iniciará la aplicación y mostrará la dirección local para acceder desde el navegador. Normalmente será:

```text
http://localhost:5173
```
Abre la dirección en el navegador. Si la configuración es correcta, la interfaz podrá comunicarse con el Backend que permanece activo en la primera terminal. Mantén abiertas ambas terminales mientras pruebas el sistema:
- La primera terminal ejecuta el Backend desde `brasa-os-backend/`.
- La segunda terminal ejecuta el Frontend desde la raíz `brasa-os/`.
Si detienes cualquiera de los dos procesos, una parte de la aplicación dejará de funcionar correctamente.
#### Paso 12. Verificar el funcionamiento completo
Para comprobar que la instalación funciona, revisa los siguientes puntos:
1. El Frontend abre desde `http://localhost:5173`.
2. El Backend responde desde `http://localhost:4000/api/health`.
3. La ruta de estado confirma que la API puede comunicarse con PostgreSQL.
4. El Frontend está configurado con `VITE_USE_MOCKS=false`.
5. Puedes iniciar sesión con los perfiles de prueba cargados mediante el proceso de inicialización.
6. Las operaciones realizadas desde una terminal se reflejan en las pantallas que corresponden a través de la comunicación en tiempo real.
Para probar la sincronización, puedes abrir dos pestañas del navegador y acceder con perfiles distintos. Realiza una operación desde una de ellas y revisa si el cambio aparece en la pantalla relacionada de la otra.
#### Credenciales de prueba local
Después de ejecutar correctamente `npm run seed`, el proyecto dispone de los siguientes códigos PIN de ejemplo para probar los perfiles:

| Perfil | PIN de prueba | Función principal |
| --- | :---: | --- |
| Administrador | `1111` | Gestión de personal, métricas, avisos y configuración. |
| Mesero | `2222` | Consulta de mesas y registro de comandas. |
| Cajero | `3333` | Cobro de cuentas, sesiones de caja y cortes de turno. |
| Cocina | `4444` | Consulta y seguimiento de pedidos de alimentos. |
| Barra | `5555` | Consulta y seguimiento de pedidos de bebidas. |
| Hostess | `6666` | Recepción de clientes y asignación de mesas. |
| Inventario | `7777` | Control de existencias, insumos y compras. |

> **Aviso de seguridad:** estos PIN son credenciales de demostración para el entorno local. No deben utilizarse en producción ni compartirse como claves de acceso reales.

---
## ⚙️ Variables de entorno
Brasa-OS utiliza archivos `.env` para mantener separada la configuración de cada entorno respecto al código fuente. El proyecto tiene dos archivos de configuración principales:
- **Frontend:** archivo `.env` ubicado en la raíz del repositorio.
- **Backend:** archivo `.env` ubicado dentro de `brasa-os-backend/`.
Esta separación permite que el Frontend conozca la dirección del servidor al que debe conectarse, mientras que el Backend mantiene la configuración de la base de datos, el puerto y la autenticación.
### Variables del Frontend

| Variable | Descripción |
| --- | --- |
| `VITE_API_URL` | Dirección base de la API REST que utiliza el Frontend. |
| `VITE_WS_URL` | Dirección del servicio Backend utilizado para la comunicación WebSocket. |
| `VITE_USE_MOCKS` | Activa (`true`) o desactiva (`false`) el uso de datos simulados. |
Ejemplo para desarrollo local:

```env
VITE_API_URL=http://localhost:4000/api
VITE_WS_URL=http://localhost:4000
VITE_USE_MOCKS=false
```
### Variables del Backend

| Variable | Descripción |
| --- | --- |
| `PORT` | Puerto local en el que se inicia el servidor Node.js. |
| `DATABASE_URL` | Cadena de conexión hacia PostgreSQL. |
| `JWT_SECRET` | Clave privada para firmar y validar los tokens de autenticación. |
| `CORS_ORIGIN` | Origen del Frontend al que se permite realizar solicitudes. |
Ejemplo para desarrollo local:

```env
PORT=4000
DATABASE_URL=postgres://postgres:tu_password@localhost:5432/brasaos
JWT_SECRET=coloca_una_clave_aleatoria_y_privada
CORS_ORIGIN=http://localhost:5173
```
### Recomendaciones para configurar los archivos
- Utiliza los archivos `.env.example` como referencia para crear los archivos locales.
- No reemplaces una configuración existente sin revisar primero sus variables.
- Mantén los valores de cada entorno separados: desarrollo local y producción no deben compartir necesariamente las mismas direcciones ni credenciales.
- No introduzcas contraseñas, tokens o claves privadas directamente en los archivos del código fuente.
- No subas los archivos `.env` reales al repositorio.
- Recuerda que las variables del Frontend que comienzan con `VITE_` se incorporan a los archivos compilados durante la construcción de la aplicación. No deben contener secretos.

---
## ☁️ Despliegue en la nube

**Brasa-OS** se encuentra desplegado en **Amazon Web Services (AWS)** bajo la siguiente estructura general:

* **Acceso compartido desde navegador:** Permite que diferentes dispositivos accedan al sistema mediante un navegador web y trabajen sobre una misma instalación.
* **Entorno del servidor:** Utiliza una instancia **Amazon EC2** con **Debian 13**, dentro de la cual se ejecutan los componentes necesarios para entregar la interfaz, procesar las solicitudes, mantener la comunicación en tiempo real y almacenar los registros operativos.
* **Organización de la infraestructura:** Está diseñada para que los usuarios tengan un único punto de acceso web, mientras que los servicios encargados de procesar y guardar la información permanecen dentro del entorno del servidor.

### Componentes del entorno de producción en la nube 

* **Amazon EC2:**
  * Proporciona el servidor virtual donde se ejecuta Brasa-OS.
  * En esta instancia se encuentran instalados el sistema operativo, el servidor web, el entorno de Node.js, el proceso del Backend y PostgreSQL.
  * Al estar alojados en una misma máquina virtual, estos componentes se comunican internamente sin necesidad de publicar cada servicio como un acceso independiente para los usuarios.
* **Debian 13:**
  * Es el sistema operativo instalado en la instancia.
  * Proporciona el entorno Linux sobre el cual se ejecutan y administran los servicios utilizados por la aplicación.
* **Nginx:**
  * Es el servidor web que recibe las conexiones de los navegadores.
  * Su trabajo consiste en entregar los archivos compilados del Frontend y dirigir hacia el Backend las solicitudes que necesitan procesamiento.
  * Permite que el usuario acceda a la aplicación desde una dirección web, sin tener que conocer cómo están distribuidos internamente los servicios.
* **Node.js y Express:**
  * El Backend se ejecuta como un servicio de Node.js utilizando Express.
  * Es responsable de procesar las solicitudes, aplicar las validaciones de negocio, comunicarse con PostgreSQL y gestionar los avisos que se distribuyen mediante WebSocket.
* **PM2:**
  * Supervisa el proceso del Backend.
  * Permite revisar si el servicio se encuentra activo, consultar sus registros y administrarlo cuando es necesario reiniciarlo.
  * Facilita que el Backend vuelva a ejecutarse después de un reinicio del servidor, de acuerdo con la configuración de inicio establecida en el entorno.
* **PostgreSQL:**
  * Conserva la información operativa del sistema dentro del entorno de producción, siendo el Backend el encargado de comunicarse con ella.
  * Los usuarios no necesitan conectarse directamente a PostgreSQL; todas las operaciones de la aplicación pasan por el servidor, que determina qué información se consulta o modifica.
* **Elastic IP y reglas de seguridad:**
  * La instancia EC2 tiene asociada una dirección **Elastic IP** para mantener un punto de acceso público estable.
  * Las reglas de seguridad de AWS controlan el tráfico que llega al servidor: el acceso web se habilita para los usuarios, el acceso administrativo se limita a las conexiones autorizadas y los servicios internos no quedan abiertos directamente a Internet.

### ¿Cómo funciona el acceso desde Internet?

El recorrido de conexión y uso desde cualquier dispositivo funciona de la siguiente manera:

* **Conexión inicial:** Cuando un usuario abre Brasa-OS desde una computadora o tableta, el navegador se conecta a la dirección pública del servidor.
* **Entrega de la interfaz:** Nginx recibe la conexión y entrega los archivos del Frontend para que la aplicación se muestre en el navegador.
* **Comunicación unificada:** A partir de ese momento, las acciones del usuario se comunican con el Backend a través de la misma entrada web.
* **Procesamiento y base de datos:** Cuando se realiza una operación, Nginx dirige la solicitud hacia Node.js; el Backend procesa los datos y, cuando corresponde, consulta o actualiza PostgreSQL.
* **Notificaciones en vivo:** Después, el Backend puede enviar notificaciones a las terminales conectadas mediante WebSocket.
* **Protección interna:** Este proceso permite que las distintas áreas utilicen la misma plataforma sin tener que acceder directamente a los servicios internos del servidor.

### ¿Por qué se utiliza esta organización?

La distribución de responsabilidades permite mantener un entorno de ejecución más ordenado:

* **Acceso web:** Los usuarios acceden a la aplicación mediante el servidor web.
* **Nginx:** Centraliza la entrada de las conexiones y entrega el Frontend.
* **Node.js:** Procesa las operaciones y aplica las reglas del sistema.
* **WebSocket:** Comunica los cambios a las terminales conectadas.
* **PostgreSQL:** Conserva la información de forma persistente.
* **PM2:** Supervisa la ejecución del Backend.
* **Reglas de seguridad de AWS:** Limitan las conexiones que pueden llegar a la instancia.
* **Sin instalaciones por dispositivo:** De esta manera, no es necesario que cada dispositivo tenga instalada una copia independiente de la aplicación o una conexión directa con la base de datos.

### Consideraciones para mantener el entorno

El despliegue no termina cuando la aplicación queda disponible; también es necesario mantener actualizados sus componentes y cuidar la información utilizada para acceder al servidor:

* **Actualización del Frontend:** Al realizar cambios en el Frontend, se debe generar nuevamente la versión compilada para que Nginx pueda entregar los archivos actualizados.
* **Actualización del Backend:** Los cambios del Backend deben aplicarse en el entorno del servidor y el proceso de Node.js debe reiniciarse cuando sea necesario para que utilice la nueva versión.
* **Comprobación posterior:** Después de una actualización conviene comprobar que la interfaz abra correctamente, que la API responda, que PostgreSQL esté disponible y que las notificaciones en tiempo real sigan funcionando.
* **Respaldos y credenciales:** Es importante conservar respaldos de la base de datos y proteger las credenciales de acceso.
* **Estabilidad y seguridad:** Un despliegue estable depende tanto de que los servicios estén activos como de que la información y las claves necesarias para operarlos se mantengan seguras.

---
## 🔐 Seguridad y protección de credenciales
La seguridad de Brasa-OS no depende únicamente de los mecanismos de autenticación que utiliza la aplicación. También es necesario proteger los datos que permiten conectarse a la base de datos, administrar el servidor y acceder a los servicios de AWS. Por este motivo, las contraseñas, los tokens y las claves privadas deben mantenerse fuera del código fuente y del repositorio público.
### ¿Por qué es importante utilizar archivos `.env`?
Los archivos `.env` permiten guardar la configuración particular de cada entorno sin escribir los valores directamente dentro del código. Por ejemplo, el Backend necesita conocer la dirección de PostgreSQL y una clave privada para firmar los tokens de autenticación. Estos valores pueden cambiar entre la computadora de desarrollo y el servidor de producción. Al mantenerlos en variables de entorno, el mismo código puede ejecutarse en ambos lugares sin incluir las contraseñas reales en los archivos que se comparten mediante Git. Esto facilita la configuración y reduce el riesgo de que una credencial termine publicada accidentalmente.
### Información que nunca debe subirse al repositorio
Los siguientes elementos deben permanecer privados:

| Archivo o dato | Motivo de protección |
| --- | --- |
| Archivos `.env` | Pueden contener contraseñas, direcciones privadas y claves de autenticación. |
| Archivos `.pem` | Pueden contener las llaves privadas utilizadas para acceder a servidores. |
| Archivos `.key` | Pueden almacenar claves privadas o material criptográfico. |
| Archivos `.ppk` | Pueden contener llaves privadas utilizadas por herramientas SSH. |
| `credentials.json` | Puede incluir credenciales de servicios o aplicaciones. |
| Contraseñas de PostgreSQL | Permiten acceder a la información almacenada en la base de datos. |
| Tokens y claves de AWS | Pueden permitir el acceso a recursos de la cuenta en la nube. |
| `JWT_SECRET` | Permite firmar y validar los tokens utilizados por la aplicación. |
No es suficiente con ocultar estos valores en el README. Deben mantenerse fuera del repositorio y almacenarse únicamente en los equipos y servicios autorizados.
### Protección mediante `.gitignore`
El archivo `.gitignore` indica a Git qué archivos o directorios debe excluir del seguimiento. Para Brasa-OS, es importante verificar que incluya, como mínimo, las siguientes reglas:

```gitignore
.env
*.pem
*.key
*.ppk
credentials.json
```
Estas reglas ayudan a evitar que los archivos sensibles se agreguen accidentalmente al repositorio. Sin embargo, `.gitignore` no elimina automáticamente un archivo que ya fue agregado y confirmado en Git. Si una credencial se publicó por error, debe considerarse comprometida: es necesario revocarla o cambiarla, además de retirar el archivo del seguimiento del repositorio.
### Protección de la llave privada de AWS
La llave privada utilizada para administrar la instancia EC2 debe conservarse únicamente en los equipos autorizados. No debe incluirse dentro de la carpeta del proyecto ni enviarse a través del repositorio. Tampoco debe pegarse su contenido en documentos, mensajes o capturas que puedan compartirse públicamente. En sistemas Linux y macOS, SSH requiere que los permisos del archivo privado estén restringidos. Por ejemplo:

```bash
chmod 400 tu-llave.pem
```
El nombre del archivo del ejemplo debe sustituirse por el nombre real de la llave que se encuentra en el equipo autorizado. El comando modifica los permisos para limitar su lectura al propietario. En Windows, los permisos pueden revisarse desde las propiedades de seguridad del archivo, de forma que otros usuarios del equipo no tengan acceso innecesario a la llave.
### Protección de credenciales de producción
Las credenciales utilizadas en el servidor deben ser diferentes de las credenciales de prueba que aparecen en la documentación de desarrollo. Es importante utilizar una clave `JWT_SECRET` aleatoria y privada, mantener protegida la contraseña de PostgreSQL y limitar los accesos administrativos a las personas autorizadas. Los códigos PIN de ejemplo incluidos en este README solo sirven para probar una instalación local. Antes de utilizar el sistema con información real, deben configurarse credenciales propias y reemplazarse los valores de demostración. También se deben revisar periódicamente las reglas de seguridad de AWS para permitir únicamente las conexiones necesarias. El acceso administrativo al servidor debe limitarse a los equipos o direcciones autorizadas.
### Comunicación segura
La dirección de acceso de ejemplo de este README utiliza HTTP. Para un uso de producción asociado a un dominio propio, se recomienda habilitar HTTPS mediante un certificado digital. HTTPS protege la comunicación entre el navegador y el servidor al cifrar los datos que se transmiten. Esto es especialmente importante cuando se envían datos de acceso y se realizan operaciones relacionadas con las cuentas del restaurante. La configuración de HTTPS debe acompañarse de una revisión de las direcciones utilizadas por el Frontend, el Backend y las conexiones WebSocket para mantener la comunicación entre los componentes.

---
## 🛠️ Solución de errores comunes
Durante la instalación local o el funcionamiento en AWS pueden aparecer errores relacionados con la configuración, la conexión entre servicios, los permisos o los recursos disponibles. Esta sección describe algunos problemas que pueden presentarse, sus causas más habituales y las acciones que conviene revisar para resolverlos.
### 1. El navegador muestra un error de CORS
**¿Qué ocurre?** La página de Brasa-OS carga correctamente, pero al iniciar sesión o realizar una operación, el navegador bloquea la solicitud y muestra un mensaje relacionado con CORS (*Cross-Origin Resource Sharing*). **¿Por qué sucede?** El Backend tiene configurado un origen permitido mediante la variable `CORS_ORIGIN`. Si la dirección desde la que se abre el Frontend no coincide con el origen configurado en el servidor, el navegador puede impedir la comunicación. Esto puede ocurrir, por ejemplo, si el Frontend se abre desde un puerto diferente, si se utiliza una dirección pública mientras el Backend conserva la dirección local o si se mezclan direcciones HTTP y HTTPS. **¿Cómo solucionarlo?**
1. Revisa la dirección exacta que aparece en la barra del navegador.
2. Abre el archivo `.env` correspondiente al Backend.
3. Comprueba que `CORS_ORIGIN` coincida con el origen del Frontend, incluyendo el protocolo y el puerto.
4. Evita agregar una diagonal final si la configuración del proyecto no la utiliza.
5. Guarda los cambios y reinicia el Backend para que cargue la nueva configuración.
6. Vuelve a probar la operación desde el navegador.
En desarrollo local, el origen habitual del Frontend es `http://localhost:5173`.
### 2. Error `502 Bad Gateway` al abrir la aplicación en AWS
**¿Qué ocurre?** Al acceder al sistema, Nginx muestra un error `502 Bad Gateway`. La página puede no cargar correctamente o las operaciones que necesitan comunicarse con el Backend dejan de responder. **¿Por qué sucede?** Este error suele indicar que Nginx recibió la solicitud, pero no pudo obtener una respuesta válida del servicio al que debía dirigirla. Una causa posible es que el proceso de Node.js esté detenido, se haya cerrado inesperadamente o no esté escuchando en el puerto configurado. También puede ocurrir que el Backend no consiga conectarse a PostgreSQL debido a una configuración incorrecta. **¿Cómo solucionarlo?**
1. Comprueba que la instancia EC2 se encuentre encendida y que puedas acceder a ella.
2. Revisa el estado del proceso del Backend mediante PM2.
3. Consulta los registros del proceso para identificar si Node.js muestra un error al iniciar o al conectarse a PostgreSQL.
4. Verifica que el archivo `.env` del Backend tenga los valores correctos.
5. Comprueba que PostgreSQL esté activo y que la base de datos configurada exista.
6. Después de corregir el problema, reinicia el proceso del Backend mediante PM2.
7. Vuelve a abrir la aplicación y verifica que las solicitudes respondan correctamente.
Comandos útiles para revisar el proceso:

```bash
pm2 status
pm2 logs
```
### 3. Error `crypto.randomUUID is not a function` al iniciar sesión
**¿Qué ocurre?** La interfaz carga desde una dirección pública, pero al presionar el botón de inicio de sesión aparece el error `crypto.randomUUID is not a function`. **¿Por qué sucede?** Algunas funciones criptográficas del navegador están restringidas a contextos considerados seguros. Normalmente, estos contextos incluyen `localhost` durante el desarrollo y sitios que utilizan HTTPS. Si se accede mediante HTTP desde una IP pública, el navegador puede no permitir el uso de determinadas funciones. En ese caso, el proceso de inicio de sesión puede detenerse cuando intenta generar un identificador. **¿Cómo solucionarlo?** En el proyecto se incorporó una función auxiliar de respaldo (*fallback*) en `src/shared/uuid.ts` para generar identificadores únicos en entornos donde la función nativa no está disponible. Si el error vuelve a presentarse:
1. Comprueba que la versión del Frontend desplegada incluya esa función auxiliar.
2. Verifica que la compilación publicada corresponda al código actualizado.
3. Comprueba que el navegador esté cargando los archivos nuevos y no una versión anterior.
4. Para un entorno de producción con dominio propio, habilita HTTPS mediante un certificado digital.
### 4. El Frontend continúa intentando conectarse a `localhost` en producción
**¿Qué ocurre?** Aunque se modificó el archivo `.env` en el servidor, los usuarios que acceden desde otros dispositivos observan que el Frontend intenta conectarse a `http://localhost:4000`. Como `localhost` representa el propio dispositivo del usuario, el navegador intenta encontrar el Backend en la computadora o tableta desde la que se abrió la aplicación, no en la instancia EC2. **¿Por qué sucede?** Vite incorpora las variables que comienzan con `VITE_` dentro de los archivos del Frontend durante el proceso de compilación. Por eso, modificar el `.env` después de generar los archivos de producción no cambia automáticamente la configuración que ya quedó incorporada en ellos. **¿Cómo solucionarlo?**
1. Revisa las variables del `.env` de la raíz del proyecto.
2. Comprueba que las direcciones correspondan al entorno de producción y no a `localhost`.
3. Asegúrate de que `VITE_USE_MOCKS` tenga el valor adecuado para producción.
4. Ejecuta nuevamente el proceso de compilación del Frontend.
5. Publica los archivos generados y verifica que Nginx esté entregando la versión nueva.
6. Abre la aplicación desde otro dispositivo para comprobar que ya no intenta conectarse a la dirección local.
Recuerda que los cambios de las variables `VITE_` requieren generar una nueva compilación para reflejarse en los archivos publicados.
### 5. La compilación termina con el mensaje `Killed`
**¿Qué ocurre?** Al ejecutar `npm run build`, el proceso se detiene y la terminal muestra el mensaje `Killed`, sin completar la generación de los archivos del Frontend. **¿Por qué sucede?** La compilación puede necesitar una cantidad de memoria RAM superior a la disponible en una instancia pequeña de EC2. Cuando Linux se queda sin memoria suficiente, puede detener un proceso para evitar que el sistema completo deje de responder. **¿Cómo solucionarlo?**
1. Revisa cuánta memoria tiene disponible la instancia.
2. Comprueba si otros servicios están utilizando una parte importante de la RAM.
3. Si el servidor tiene recursos limitados, considera realizar la compilación en un equipo local y transferir los archivos generados al servidor.
4. Otra alternativa es habilitar memoria de intercambio (*Swap*) en Linux. En el entorno descrito se utilizó un archivo de intercambio de 2 GB como apoyo para la memoria RAM.
5. Cuando la memoria esté disponible, vuelve a ejecutar la compilación.
El uso de Swap puede ayudar a completar procesos que necesitan memoria adicional, aunque no sustituye la memoria RAM física ni garantiza el mismo rendimiento.
### 6. Error `UNPROTECTED PRIVATE KEY FILE` al conectarse por SSH
**¿Qué ocurre?** Al intentar conectarse a la instancia EC2 mediante SSH, la terminal muestra un mensaje indicando que los permisos de la llave privada son demasiado abiertos y rechaza utilizar el archivo. **¿Por qué sucede?** SSH comprueba que la llave privada no pueda ser leída por otros usuarios. Si el archivo permite accesos demasiado amplios, la conexión se bloquea para evitar que una persona no autorizada pueda copiar la llave. **¿Cómo solucionarlo?** En Linux o macOS, abre una terminal en la ubicación de la llave y ejecuta:

```bash
chmod 400 tu-llave.pem
```
Sustituye `tu-llave.pem` por el nombre real del archivo. En Windows, revisa las propiedades de seguridad del archivo y limita los permisos de lectura al usuario autorizado. Después vuelve a intentar la conexión SSH. No cambies los permisos para hacer que la llave sea accesible a todos los usuarios.
### 7. El Backend indica que la base de datos no existe o no puede conectarse
**¿Qué ocurre?** Al iniciar el Backend aparece un error de conexión con PostgreSQL, o el servidor indica que no encuentra la base de datos configurada. **¿Por qué sucede?** Puede haber una diferencia entre el nombre de la base de datos creada y el nombre escrito en `DATABASE_URL`. Por ejemplo, la base local puede llamarse `brasa_os`, mientras que el archivo `.env` intenta conectarse a `brasaos`. También puede suceder si PostgreSQL está detenido, el puerto configurado no es el correcto o la contraseña del usuario no coincide. **¿Cómo solucionarlo?**
1. Comprueba que el servicio de PostgreSQL se encuentre activo.
2. Verifica que la base de datos exista.
3. Revisa el nombre de la base al final de `DATABASE_URL`.
4. Confirma el usuario, la contraseña, el host y el puerto de conexión.
5. Comprueba que el usuario tenga permisos para conectarse a la base.
6. Reinicia el Backend después de corregir la configuración.
Para listar las bases de datos desde `psql`, puedes utilizar:

```sql
\l
```
Para comprobar el nombre de la base a la que estás conectado:

```sql
SELECT current_database();
```
### 8. Se pierden datos o aparecen registros inesperados después de ejecutar `npm run seed`
**¿Qué ocurre?** Después de volver a ejecutar el proceso de carga inicial, aparecen datos de ejemplo o se detectan cambios no esperados en la información que ya se había registrado. **¿Por qué sucede?** El proceso `seed` está destinado a preparar los datos iniciales de una instalación. Ejecutarlo sobre una base que ya contiene información personalizada puede producir resultados no deseados, dependiendo de las operaciones definidas en el script. **¿Cómo solucionarlo?**
1. Evita ejecutar nuevamente `npm run seed` sobre una base de datos que contiene información de trabajo.
2. Antes de realizar pruebas, confirma que estás utilizando una base de desarrollo y no la base de producción.
3. Revisa el contenido de `db/seed.js` para conocer qué registros crea o modifica.
4. Mantén respaldos antes de realizar cambios importantes.
5. Si necesitas preparar otra instalación de prueba, utiliza una base de datos independiente.
El proceso de inicialización debe ejecutarse como parte de la preparación de una base nueva, no como una operación de mantenimiento habitual.
### 9. Aparece un error `404 Not Found` al recargar una sección interna
**¿Qué ocurre?** La aplicación funciona al navegar desde sus menús, pero al presionar `F5` o recargar el navegador dentro de una sección interna aparece un error `404 Not Found`. **¿Por qué sucede?** Brasa-OS utiliza React como una aplicación de página única (*SPA*). Las diferentes vistas se administran desde el Frontend y no necesariamente corresponden a archivos o directorios físicos dentro del servidor web. Cuando el navegador recarga una dirección interna, realiza una nueva solicitud a Nginx. Si el servidor intenta encontrar esa dirección como si fuera un archivo independiente, puede responder que no existe. **¿Cómo solucionarlo?** Revisa la configuración de Nginx para que las solicitudes de las rutas del Frontend puedan regresar al archivo principal `index.html`. De esta manera, React podrá interpretar la dirección solicitada y mostrar la vista correspondiente. Después de realizar el ajuste, prueba tanto la navegación interna como la recarga directa de las secciones.
### 10. El Frontend no puede comunicarse con el Backend local
**¿Qué ocurre?** La interfaz se abre, pero las operaciones no se procesan. Pueden aparecer mensajes de conexión rechazada, solicitudes fallidas o datos que no se actualizan. **¿Por qué sucede?** El problema puede presentarse si el Backend no está iniciado, si se configuró un puerto diferente al que utiliza el Frontend o si `VITE_USE_MOCKS` continúa activado. También puede ocurrir si el archivo `.env` del Frontend contiene una dirección incorrecta o si se modificó la configuración sin reiniciar Vite. **¿Cómo solucionarlo?**
1. Comprueba que la terminal del Backend siga abierta y que el servidor no haya mostrado errores.
2. Abre `http://localhost:4000/api/health` para revisar la respuesta de la API.
3. Revisa las variables `VITE_API_URL` y `VITE_WS_URL` del Frontend.
4. Confirma que `VITE_USE_MOCKS=false` cuando quieras utilizar el Backend real.
5. Si modificaste el `.env` del Frontend, detén Vite con `Ctrl + C` y vuelve a ejecutar `npm run dev`.
6. Abre nuevamente la aplicación y prueba la operación.
   
## 👥 Equipo de desarrollo
Brasa-OS fue desarrollado como un proyecto de trabajo colaborativo. En esta sección se identifican los integrantes responsables de su construcción y las funciones desempeñadas durante el desarrollo.

| Integrante | Rol / Responsabilidad | 
| --- | --- | --- |
| `[Raul Alejandro Beltran Callejas]` | `[Frontend]` | 
| `[Sugely Garcia Diaz]` | `[Backend]` | 
| `[Cuauhtémoc Flores Estrata]` | `[Despliegue en la nube]` | 
| `[Williams Alejandro Diaz]` | `[Backend y Despliegue en la nube]` | 
**Fecha de elaboración / actualización:** Diciembre de 2026.

---
## 📌 Notas finales
- El repositorio contiene el Frontend en la carpeta raíz y el Backend en `brasa-os-backend/`.
- Para explorar únicamente la interfaz, utiliza el modo demostración.
- Para probar la operación integrada, configura PostgreSQL y ejecuta el modo completo.
- Los archivos `.env` reales y las llaves privadas deben permanecer fuera del repositorio.
- Los PIN incluidos en este documento son exclusivamente para pruebas locales.
- La infraestructura de producción descrita utiliza AWS EC2, Debian 13, Nginx, Node.js, PM2 y PostgreSQL.
- Antes de utilizar el sistema con información real, revisa las credenciales, las reglas de acceso, los respaldos y la configuración de HTTPS.

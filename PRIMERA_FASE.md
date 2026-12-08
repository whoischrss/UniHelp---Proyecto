# Documentación de la Primera Fase - UniHelp

Este documento detalla todas las actividades, configuraciones y resultados obtenidos durante la **Fase 1: Base de Datos y Configuración Inicial (Backend Core)** del proyecto **UniHelp**.

---

## Resumen General de la Fase 1
La primera fase tuvo como propósito establecer los cimientos técnicos de la infraestructura de persistencia y el núcleo del servidor backend, garantizando un entorno robusto, contenedorizado y tipado con TypeScript mediante **NestJS** y **Prisma ORM** sobre **PostgreSQL**.

---

## Detalle de Tareas Ejecutadas

### TAREA-01: Inicialización del Proyecto NestJS y Estructura Base
* **Objetivo:** Configurar el entorno de contenedores para la base de datos e inicializar el servidor backend.
* **Acciones Realizadas:**
  1. Se creó el archivo `docker-compose.yml` en la raíz del proyecto configurando una instancia oficial de **PostgreSQL (v15-alpine)** con persistencia de volúmenes y credenciales institucionales dedicadas (`unihelp_db`).
  2. Se ejecutó el levantamiento del contenedor de base de datos (`docker compose up -d`), verificando su correcta operación en el puerto `5432`.
  3. Se inicializó el proyecto backend utilizando el CLI oficial de **NestJS** con **TypeScript** dentro del directorio `/backend`.
  4. Se instalaron las dependencias base de NestJS y se configuró el archivo de variables de entorno (`.env`) con la cadena de conexión a PostgreSQL y la clave secreta para JWT.

### TAREA-02: Modelado de Base de Datos y Migraciones (Prisma)
* **Objetivo:** Definir el esquema relacional completo del sistema y sincronizarlo con el motor de base de datos.
* **Acciones Realizadas:**
  1. Se configuró **Prisma ORM** (Prisma 7) y se estableció el proveedor de base de datos como `postgresql`.
  2. Se diseñó el modelo de datos relacional en `prisma/schema.prisma` incorporando las entidades principales del sistema:
     * **`User`**: Gestión de usuarios institucionales con roles diferenciados (`ADMIN`, `TECHNICIAN`, `SOLICITANT`) y control de estado activo.
     * **`Category`**: Catálogo de tipos de incidencias (Cómputo, Internet, Proyectores, Mobiliario, Infraestructura).
     * **`Location`**: Catálogo de ubicaciones físicas (Edificio y Aula/Área).
     * **`Report`**: Entidad central de incidencias con estados (`PENDING`, `IN_PROGRESS`, `WAITING_PARTS`, `RESOLVED`, `CANCELLED`), niveles de prioridad y relaciones estrictas con creador, técnico asignado, categoría y ubicación.
     * **`ReportLog`**: Bitácoras detalladas de seguimiento técnico y cambios de estatus.
     * **`Attachment`**: Registro de archivos y evidencias adjuntas a los reportes.
  3. Se sincronizó exitosamente el esquema con la base de datos utilizando comandos de migración (`npx prisma7 db push`) y se generó el cliente tipado (`npx prisma7 generate`).
  4. Se validó mediante el cliente de base de datos (`psql` en Docker) que las 6 tablas relacionales (`users`, `categories`, `locations`, `reports`, `report_logs`, `attachments`) se encuentran creadas y operativas.

---

## Entregables Generados en la Fase 1
* `docker-compose.yml` (Orquestador de PostgreSQL)
* Carpeta `/backend` (Proyecto base NestJS)
* `backend/prisma/schema.prisma` (Modelo relacional completo)
* `backend/.env` (Configuración de entorno)
* `REQUISITOS_EQUIPO.txt` (Guía rápida para integración de compañeros de equipo)

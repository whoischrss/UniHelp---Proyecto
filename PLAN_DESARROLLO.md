# Plan de Desarrollo - UniHelp

Este documento detalla el plan de actuación por fases y tareas específicas para el desarrollo de la aplicación web **UniHelp**.

---

## Fase 1: Base de Datos y Configuración Inicial (Backend Core)

### TAREA-01: Inicialización del Proyecto NestJS y Estructura Base
* **Descripción:** Configurar el proyecto base con NestJS, TypeScript, Prisma ORM y Docker Compose para PostgreSQL.
* **Archivos:** `docker-compose.yml`, `package.json`, `tsconfig.json`, `prisma/schema.prisma`.
* **Dependencias:** Ninguna.
* **Resultado esperado:** Contenedores de PostgreSQL y entorno backend listos y corriendo.
* **Criterios de término:** `docker compose up` levanta BD y API sin errores.
* **Pruebas:** Healthcheck del servidor y prueba de conexión Prisma a PostgreSQL.

### TAREA-02: Modelado de Base de Datos y Migraciones (Prisma)
* **Descripción:** Definir las tablas relacionales en Prisma (`User`, `Role`, `Category`, `Location`, `Report`, `ReportLog`, `Attachment`).
* **Archivos:** `prisma/schema.prisma`, migraciones iniciales.
* **Dependencias:** TAREA-01.
* **Resultado esperado:** Esquema relacional creado en PostgreSQL con llaves primarias y foráneas.
* **Criterios de término:** Ejecución exitosa de `prisma migrate dev`.
* **Pruebas:** Verificación de tablas en PostgreSQL con Prisma Studio.

---

## Fase 2: Desarrollo del Backend y API REST

### TAREA-03: Módulo de Autenticación y Autorización (JWT & RBAC)
* **Descripción:** Implementar registro, login, hashing con bcrypt y validación de tokens JWT con Guards por roles.
* **Archivos:** `src/auth/`, `src/users/`, `src/common/guards/`.
* **Dependencias:** TAREA-02.
* **Resultado esperado:** Endpoints `/api/auth/login` y `/api/auth/register` operativos con control RBAC.
* **Criterios de término:** Endpoints de autenticación operativos con respuesta de token.
* **Pruebas:** Pruebas de endpoints con Postman/Curl (tokens válidos y acceso por roles).

### TAREA-04: Módulo de Catálogos y Ubicaciones
* **Descripción:** Endpoints CRUD protegidos para gestionar edificios, aulas, categorías y prioridades.
* **Archivos:** `src/catalogs/`, `src/locations/`.
* **Dependencias:** TAREA-03.
* **Resultado esperado:** APIs disponibles para poblar y consultar catálogos (Admin).
* **Criterios de término:** Operaciones CRUD funcionales para administradores.
* **Pruebas:** Verificación de permisos por rol.

### TAREA-05: Módulo de Reportes e Incidencias (Core)
* **Descripción:** Endpoints para crear reportes, listar según rol, cambiar estados y adjuntar evidencias.
* **Archivos:** `src/reports/`, `src/reports/dto/`.
* **Dependencias:** TAREA-03, TAREA-04.
* **Resultado esperado:** Sistema completo de gestión de incidencias por API REST.
* **Criterios de término:** Ciclo de vida completo del reporte testeable vía API.
* **Pruebas:** Pruebas de reglas de negocio en endpoints.


---

## Fase 3: Desarrollo del Frontend (React + Vite)

### TAREA-06: Inicialización del Frontend y Autenticación
* **Descripción:** Crear app React con Vite, enrutamiento y vistas de login con persistencia de tokens.
* **Archivos:** `src/App.jsx`, `src/pages/Login.jsx`, `src/context/AuthContext.jsx`, `src/services/api.js`.
* **Dependencias:** TAREA-03.
* **Resultado esperado:** Interfaz de login conectada al backend y redirección por roles.
* **Criterios de término:** Inicio de sesión exitoso y almacenamiento de sesión.
* **Pruebas:** Pruebas de interfaz (login correcto y credenciales inválidas).

### TAREA-07: Vistas y Módulo del Solicitante
* **Descripción:** Dashboard del solicitante, creación de reportes y listado con seguimiento de estatus.
* **Archivos:** `src/pages/SolicitantDashboard.jsx`, `src/components/CreateReportModal.jsx`, `src/components/ReportList.jsx`.
* **Dependencias:** TAREA-05, TAREA-06.
* **Resultado esperado:** Vista funcional para registrar y seguir fallas.
* **Criterios de término:** Creación exitosa de reportes desde la UI.
* **Pruebas:** Pruebas de flujo del solicitante.

### TAREA-08: Vistas y Módulo del Técnico de Soporte
* **Descripción:** Bandeja de trabajo para técnicos para actualizar estatus, notas y cierre de incidencias.
* **Archivos:** `src/pages/TechnicianDashboard.jsx`, `src/components/ReportActionModal.jsx`.
* **Dependencias:** TAREA-05, TAREA-06.
* **Resultado esperado:** Bandeja operativa para técnicos.
* **Criterios de término:** Actualización de estatus reflejada en base de datos.
* **Pruebas:** Pruebas de actualización de reportes.

### TAREA-09: Vistas y Módulo del Administrador y Dashboard
* **Descripción:** Panel de administración de usuarios, catálogos y métricas globales.
* **Archivos:** `src/pages/AdminDashboard.jsx`, `src/components/UserManagement.jsx`, `src/components/StatsView.jsx`.
* **Dependencias:** TAREA-04, TAREA-05, TAREA-06.
* **Resultado esperado:** Panel global de control operativo e institucional.
* **Criterios de término:** Visualización correcta de métricas y catálogos.
* **Pruebas:** Pruebas de acceso restringido.

---

## Fase 4: Integración, Pruebas E2E y Despliegue

### TAREA-10: Integración Completa y Pruebas End-to-End
* **Descripción:** Conexión del frontend y backend en contenedores Docker Compose validando flujos de roles.
* **Archivos:** `docker-compose.yml`.
* **Dependencias:** TAREA-07, TAREA-08, TAREA-09.
* **Resultado esperado:** Aplicación UniHelp 100% integrada y funcional en Docker.
* **Criterios de término:** Flujos completos (Crear -> Asignar -> Resolver) sin errores CORS.
* **Pruebas:** Pruebas de integración E2E con los 3 roles.

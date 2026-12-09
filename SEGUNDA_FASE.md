# Documentación de la Segunda Fase - UniHelp

Este documento detalla las actividades, implementaciones y resultados obtenidos durante la **Fase 2: Módulos de Core Auth y Gestión de Reportes (Backend)** del proyecto **UniHelp**.

---

## Resumen General de la Fase 2
La segunda fase se enfocó en la implementación de la lógica de negocio fundamental sobre la infraestructura base establecida en la Fase 1. Se integraron mecanismos de autenticación segura (JWT/bcrypt) y se desarrollaron los servicios para la gestión completa de incidencias, siguiendo las reglas de rol (RBAC) definidas en la matriz de actores.

---

## Detalle de Tareas Ejecutadas

### TAREA-03: Implementación de Autenticación y Seguridad (Auth Module)
* **Objetivo:** Garantizar el acceso seguro al sistema y la gestión de identidades.
* **Acciones Realizadas:**
  1.  Creación del módulo `Auth` en NestJS.
  2.  Implementación de estrategias de login y registro utilizando `Passport` y `JWT`.
  3.  Integración de `bcrypt` para el cifrado de contraseñas.
  4.  Configuración de los guards de protección (`JwtAuthGuard`) para proteger los endpoints según el rol del usuario.

### TAREA-04: Desarrollo de Servicios para Reportes (Report Module)
* **Objetivo:** Permitir el flujo completo de vida de un reporte de incidencia.
* **Acciones Realizadas:**
  1.  Implementación de los controladores y servicios para las operaciones CRUD de reportes:
      *   `create`: Creación de reportes por parte de usuarios `SOLICITANT`.
      *   `read`: Listado filtrado (propios, asignados, todos según rol).
      *   `update`: Cambio de estado (`IN_PROGRESS`, `RESOLVED`, etc.) con validaciones de negocio.
  2.  Implementación de `ReportLog` para trazabilidad de cambios en los estados de los reportes.
  3.  Aplicación de reglas de negocio para restricción de cambios en reportes según el rol (`technician_id` vs usuario autenticado).

### TAREA-05: Módulos de Apoyo (Usuarios, Categorías, Ubicaciones)
* **Objetivo:** Gestión de datos maestros del sistema.
* **Acciones Realizadas:**
  1.  Endpoints de administración para gestión de catálogos (`Categories` y `Locations`).
  2.  Endpoint de gestión de usuarios (`Users`) exclusivo para administradores.

---

## Entregables Generados en la Fase 2
* `/backend/src/auth`: Módulo de autenticación (guards, strategies, controller, service).
* `/backend/src/reports`: Módulo de gestión de incidencias.
* `/backend/src/users`: Módulo de gestión de usuarios.
* `/backend/src/shared`: DTOs y utilidades comunes.
* Reglas de validación implementadas en los servicios según `matriz_actores.md`.

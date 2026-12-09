# UniHelp funcional de punta a punta — Diseño

Fecha: 2026-12-08 · Estado: aprobado por el usuario (correos fuera de alcance)

## Intención
Los documentos de Fase 2–4 describen funcionalidad que no existe en el código: el backend
solo tiene módulos vacíos y el frontend es la plantilla de Vite. El objetivo es que UniHelp
funcione de verdad: un Solicitante reporta una falla, el Administrador la asigna (o un Técnico
la toma), el Técnico la resuelve y el Solicitante la califica, cada rol con su panel.

## Metas
- API REST NestJS bajo `/api` con JWT + bcrypt y RBAC por rol (matriz_actores.md).
- Frontend React + Vite + TypeScript con login, rutas privadas por rol y un panel por rol.
- Todo levantable con Docker Compose (db + backend + frontend) y también en local.
- Pruebas E2E del flujo Crear → Asignar → Resolver con los 3 roles.

## No-metas
- Notificaciones por correo (pospuesto por decisión del usuario).
- Rol Auditor separado (integrado en Administrador, como dice la matriz).
- Almacenamiento de adjuntos en la nube (se guardan en disco local `uploads/`).

## Enfoque elegido
Cliente-Servidor por capas (Alternativa B de PROPUESTA_ARQUITECTURA), con el stack de
PROPUESTA_STACK. Se descartan monolito SSR y microservicios por estar fuera de lo ya decidido.

## Backend
- `PrismaService` global con `@prisma/adapter-pg` (Prisma 7 exige driver adapter).
- Schema: se añaden `rating Int?` y `ratingComment String?` a `Report` (permiso `report:rate`).
- Endpoints:
  - `POST /api/auth/register` (siempre crea SOLICITANT), `POST /api/auth/login`, `GET /api/auth/me`.
  - `GET/POST/PATCH/DELETE /api/users` (ADMIN; DELETE = desactivar). `GET /api/users/technicians` (ADMIN).
  - `GET /api/categories`, `GET /api/locations` (cualquier usuario autenticado); escritura solo ADMIN.
  - `/api/reports`:
    - `POST` (SOLICITANT o ADMIN).
    - `GET` filtrado por rol: SOLICITANT → propios; TECHNICIAN → asignados + bolsa de pendientes sin asignar; ADMIN → todos. Filtros `status`, `priority`.
    - `GET /:id` con logs y adjuntos, respetando visibilidad.
    - `PATCH /:id` editar título/descr/categoría/ubicación/prioridad: dueño solo en PENDING; ADMIN siempre.
    - `PATCH /:id/assign` (ADMIN) asigna/reasigna técnico.
    - `PATCH /:id/take` (TECHNICIAN) auto-asignación de un pendiente sin técnico.
    - `PATCH /:id/status` técnico asignado o ADMIN; prohibido si RESOLVED/CANCELLED salvo ADMIN.
    - `PATCH /:id/cancel` dueño solo en PENDING (RN-01); ADMIN siempre.
    - `POST /:id/comments` dueño, técnico asignado o ADMIN → ReportLog con action COMMENT.
    - `PATCH /:id/rate` dueño, solo si RESOLVED, 1–5.
    - `POST /:id/attachments` (multipart, imagen/PDF ≤ 5 MB) y archivos servidos en `/uploads`.
  - `GET /api/dashboard/stats` (ADMIN): totales por estado, prioridad, categoría, por técnico, rating promedio.
- Todo cambio de estado/asignación crea `ReportLog`.
- Seguridad: `ValidationPipe` (whitelist), Helmet, rate limiting en `/api/auth/*`, CORS al origen del frontend.
- Seed: admin, técnico y solicitante de ejemplo + categorías y ubicaciones.

## Frontend
- React Router, Axios con interceptor Bearer y cierre de sesión en 401, `AuthContext` en localStorage.
- Páginas: Login, Registro, Solicitante (mis reportes + crear + detalle/cancelar/calificar),
  Técnico (asignados + bolsa, cambiar estado, notas), Admin (todos los reportes con asignación,
  usuarios, catálogos, métricas). Detalle de reporte compartido con bitácora y adjuntos.
- URL del API por `VITE_API_URL` (por defecto `http://localhost:3000/api`).

## Despliegue
- `docker-compose.yml`: `postgres` (host 5433), `backend` (3000, aplica migraciones y seed al arrancar), `frontend` (nginx, 8080).
- Dockerfiles para backend y frontend.

## Decisiones que tomé yo (revisables)
- Registro público solo crea Solicitantes; técnicos y admins los crea el Admin.
- Eliminar usuarios = desactivar (`isActive=false`), no borrado físico.
- Se quita `@nestjs/observe` del arranque si estorba; se deja si no molesta.

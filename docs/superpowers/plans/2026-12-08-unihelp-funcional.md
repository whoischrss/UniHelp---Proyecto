# UniHelp funcional — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Backend NestJS + frontend React funcionales para los 3 roles, desplegables con Docker Compose.

**Architecture:** API REST `/api` por módulos (auth, users, catalogs, reports, dashboard) sobre un `PrismaService` global; SPA React que consume la API con JWT Bearer.

**Tech Stack:** NestJS 12, Prisma 7 + `@prisma/adapter-pg`, PostgreSQL 15, passport-jwt, bcrypt, helmet, @nestjs/throttler, Vitest + supertest; React 19 + Vite 8 + react-router + axios.

**Spec:** `docs/superpowers/specs/2026-12-08-unihelp-funcional-design.md`

## Global Constraints
- ESM (`"type": "module"`), imports relativos con sufijo `.js` en el backend.
- Prefijo global `/api`; el CLI de Prisma es `npx prisma7 ... --config prisma7.config.ts`.
- Postgres de Docker en host `5433` (el 5432 lo ocupa un PostgreSQL nativo).
- Roles: `ADMIN`, `TECHNICIAN`, `SOLICITANT`; estados `PENDING, IN_PROGRESS, WAITING_PARTS, RESOLVED, CANCELLED`.
- Sin correos.

## Review Focus
- Solicitante intenta cancelar un reporte IN_PROGRESS → 403/400, no cambia (RN-01). Test E2E.
- Técnico intenta cambiar estado de un reporte no asignado → 403. Test E2E.
- Técnico cambia estado de un reporte RESOLVED → 400; admin sí puede. Test E2E.
- Usuario desactivado intenta login → 401. Test E2E.
- Calificar reporte no RESOLVED o rating fuera de 1–5 → 400. Test E2E.

---

### Task 1: Infra backend (Prisma, config, seguridad, seed)
**Files:** `prisma/schema.prisma` (+rating, ratingComment), nueva migración, `src/prisma/prisma.service.ts`, `src/prisma/prisma.module.ts` (global), `src/main.ts` (prefijo `/api`, CORS, helmet, ValidationPipe whitelist+transform, static `/uploads`), `prisma/seed.ts`, `package.json` scripts `db:migrate`, `db:seed`.
- [ ] Instalar `@prisma/adapter-pg@7 pg helmet @nestjs/throttler`.
- [ ] Migración `add_rating`; seed crea `admin@unihelp.edu / Admin123!`, `tecnico@unihelp.edu / Tecnico123!`, `solicitante@unihelp.edu / Solicitante123!`, 4 categorías, 4 ubicaciones (idempotente con upsert).
- [ ] Verificar: `npm run build` OK y `npm run db:seed` dos veces sin error.

### Task 2: Auth + RBAC
**Files:** `src/auth/{auth.controller,auth.service,jwt.strategy,jwt-auth.guard,roles.guard,roles.decorator,current-user.decorator}.ts`, `src/auth/dto/{login,register}.dto.ts`, `src/users/*`.
**Produces:** `@Roles(...RoleType[])`, `@CurrentUser(): JwtUser {id,email,role,fullName}`, guards globales (`JwtAuthGuard` + `RolesGuard`) con `@Public()` para excepciones.
- [ ] E2E: register→token, login correcto/incorrecto, usuario inactivo → 401, `/auth/me`, `/users` con solicitante → 403.
- [ ] Users ADMIN: list, create (con rol), update (rol, isActive, nombre, password opcional), DELETE = desactivar, `GET /users/technicians`.

### Task 3: Catálogos
**Files:** `src/catalogs/{catalogs.module,categories.controller,locations.controller,catalogs.service}.ts` + DTOs.
- [ ] GET para autenticados; POST/PATCH/DELETE solo ADMIN; DELETE en uso → 409.

### Task 4: Reportes
**Files:** `src/reports/{reports.controller,reports.service}.ts`, `src/reports/dto/*`.
- [ ] Endpoints y reglas exactamente como en la spec; cada transición escribe `ReportLog` (`CREATED, UPDATED, ASSIGNED, TAKEN, STATUS_CHANGED, CANCELLED, COMMENT, RATED, ATTACHMENT`).
- [ ] Adjuntos con multer diskStorage en `uploads/`, mimetypes `image/*` y `application/pdf`, 5 MB.
- [ ] E2E del flujo completo + los casos de Review Focus.

### Task 5: Dashboard
**Files:** `src/dashboard/*`. `GET /api/dashboard/stats` → `{ total, byStatus, byPriority, byCategory, byTechnician, avgRating }`.

### Task 6: Frontend
**Files:** `frontend/src/{api/client.ts, api/types.ts, context/AuthContext.tsx, components/*, pages/*}`, `App.tsx`, `index.css`.
- [ ] Login/Registro, rutas por rol, panel Solicitante, Técnico, Admin (reportes, usuarios, catálogos, métricas), detalle de reporte con bitácora, comentarios, adjuntos y calificación.
- [ ] Verificar: `npm run build` y prueba manual de los 3 roles contra el backend.

### Task 7: Docker y docs
**Files:** `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`, `.dockerignore`s, `REQUISITOS_EQUIPO.txt` actualizado, `.gitignore` (dist, uploads).
- [ ] `docker compose up --build` levanta los 3 servicios y el login funciona en `http://localhost:8080`.

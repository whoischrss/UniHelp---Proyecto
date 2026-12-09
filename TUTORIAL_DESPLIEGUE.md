# Tutorial: desplegar UniHelp desde cero

Esta guía es para quien acaba de clonar el repositorio y quiere ver UniHelp funcionando. Sigue los pasos en orden.

UniHelp tiene tres partes:

| Parte | Tecnología | Dónde queda |
|---|---|---|
| Base de datos | PostgreSQL 15 | `localhost:5433` |
| API (backend) | NestJS + Prisma | http://localhost:3000/api |
| Interfaz (frontend) | React + Vite | http://localhost:8080 (Docker) o http://localhost:5173 (desarrollo) |

Hay dos formas de levantarlo:

- **Opción A, todo con Docker.** Un solo comando. Úsala para probar, presentar o desplegar en un servidor.
- **Opción B, desarrollo local.** Solo la base de datos va en Docker; el backend y el frontend corren en tu máquina y se recargan al guardar cambios. Úsala para programar.

---

## 1. Instala los requisitos

| Programa | Versión | Cómo comprobarlo |
|---|---|---|
| Git | cualquiera reciente | `git --version` |
| Docker Desktop (incluye Docker Compose) | 24 o superior | `docker --version` y `docker compose version` |
| Node.js (solo para la opción B) | 20 o superior | `node -v` |

Antes de seguir, **abre Docker Desktop** y espera a que diga que está corriendo. Si no, los comandos `docker` fallan con un error de conexión.

## 2. Clona el repositorio

```bash
git clone https://github.com/whoischrss/UniHelp---Proyecto.git
cd UniHelp---Proyecto
```

Todos los comandos siguientes se ejecutan desde esta carpeta (la raíz del proyecto), salvo que se indique otra.

---

## 3. Opción A: todo con Docker

### 3.1 Levanta los contenedores

```bash
docker compose up -d --build
```

La primera vez tarda unos minutos porque descarga imágenes e instala dependencias. Al terminar deben aparecer `unihelp_postgres`, `unihelp_backend` y `unihelp_frontend` como `Started`.

Al arrancar, el backend hace dos cosas solo:
1. Crea las tablas de la base de datos (migraciones de Prisma).
2. Crea usuarios, categorías y ubicaciones de prueba. Se puede ejecutar muchas veces sin duplicar nada.

### 3.2 Comprueba que todo esté arriba

```bash
docker compose ps
```

Los tres servicios deben estar en `Up`, y `unihelp_postgres` además en `(healthy)`.

Luego verifica la API:

```bash
curl http://localhost:3000/api/health
```

Debe responder `{"status":"ok"}`. También puedes abrir esa dirección en el navegador.

Si el backend no está en `Up`, revisa su log:

```bash
docker compose logs backend
```

Al final del log debe aparecer `Nest application successfully started`.

### 3.3 Entra a la aplicación

Abre **http://localhost:8080** e inicia sesión con una de estas cuentas de prueba:

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@unihelp.edu` | `Admin123!` |
| Técnico | `tecnico@unihelp.edu` | `Tecnico123!` |
| Solicitante | `solicitante@unihelp.edu` | `Solicitante123!` |

### 3.4 Prueba el flujo completo

Así compruebas que los tres roles funcionan juntos:

1. **Solicitante:** entra, haz clic en *Reportar una falla*, llena el formulario y envíalo. En el detalle, adjunta una foto.
2. **Administrador:** cierra sesión y entra como admin. En *Todos los reportes* abre el reporte, elige el técnico en *Asignar técnico* y haz clic en *Asignar*.
3. **Técnico:** entra como técnico. El reporte aparece en *Mi bandeja*. Ábrelo y cámbialo a *En proceso*, deja una nota técnica y después cámbialo a *Resuelto*.
4. **Solicitante:** vuelve a entrar, abre el reporte y califica la atención con estrellas.
5. **Administrador:** en *Panel general* verás el reporte contado como resuelto y la calificación.

### 3.5 Apagar, reiniciar y borrar datos

| Quiero… | Comando |
|---|---|
| Apagar todo (los datos se conservan) | `docker compose down` |
| Volver a encender | `docker compose up -d` |
| Reconstruir después de cambiar código | `docker compose up -d --build` |
| Borrar todo, incluida la base de datos y los archivos subidos | `docker compose down -v` |

---

## 4. Opción B: desarrollo local

### 4.1 Levanta solo la base de datos

```bash
docker compose up -d postgres
```

> **Importante:** la base de datos queda en el puerto **5433** de tu equipo, no en el 5432. Se hizo así porque si tienes PostgreSQL instalado en Windows, ese ya ocupa el 5432 y el proyecto se conectaría al servidor equivocado.

Si antes usaste la opción A, apaga el backend y el frontend de Docker para liberar los puertos 3000 y 8080:

```bash
docker compose stop backend frontend
```

### 4.2 Configura y arranca el backend

```bash
cd backend
```

Crea el archivo de configuración a partir del ejemplo:

```bash
# Git Bash, macOS o Linux
cp .env.example .env
```

```powershell
# PowerShell
Copy-Item .env.example .env
```

Instala las dependencias y prepara la base de datos:

```bash
npm install --legacy-peer-deps
npm run db:migrate
npm run db:seed
```

- `npm install` también genera el cliente de Prisma.
- `db:migrate` crea las tablas.
- `db:seed` crea las cuentas de prueba de la tabla 3.3.

Es normal que `npm install` muestre avisos `npm warn install-scripts`. El proyecto funciona igual.

Arranca la API en modo desarrollo:

```bash
npm run start:dev
```

Sabrás que arrancó cuando veas `Nest application successfully started`. La API queda en http://localhost:3000/api. Deja esta terminal abierta.

### 4.3 Arranca el frontend

En **otra terminal**, desde la raíz del proyecto:

```bash
cd frontend
npm install
npm run dev
```

Abre **http://localhost:5173**. En modo desarrollo, la pantalla de login muestra botones que llenan las cuentas de prueba con un clic.

### 4.4 Ejecuta las pruebas

Desde la carpeta `backend`, con la base de datos encendida:

```bash
npm test           # pruebas unitarias
npm run test:e2e   # pruebas de punta a punta de la API
```

Las pruebas E2E usan su propia base de datos (`unihelp_test`). La crean solas y no tocan tus datos de desarrollo.

### 4.5 Comandos útiles

Todos se ejecutan desde la carpeta `backend`:

| Comando | Para qué |
|---|---|
| `npm run db:studio` | Ver y editar la base de datos en el navegador |
| `npm run db:migrate:dev -- --name <nombre>` | Crear una migración después de cambiar `prisma/schema.prisma` |
| `npm run db:generate` | Regenerar el cliente de Prisma después de cambiar el schema |
| `npm run lint` | Revisar el código |

> **Sobre Prisma:** este proyecto usa **Prisma 7**, cuyo comando es `prisma7`. El comando `npx prisma` corresponde a una versión 8 preliminar que también está instalada y rechaza los comandos de Prisma 7. Usa siempre los scripts `npm run db:*` de esta tabla.

---

## 5. Desplegar en un servidor

La opción A también sirve para un servidor (por ejemplo, una VPS con Docker). Antes de levantarla, crea un archivo `.env` **en la raíz del proyecto**, junto a `docker-compose.yml`. Docker Compose lo lee solo:

```env
# Secreto para firmar las sesiones: una cadena larga y aleatoria (mínimo 32 caracteres).
JWT_SECRET=pon_aqui_un_secreto_largo_y_aleatorio_de_al_menos_32_caracteres

# Dirección pública de la API, tal como la escribe el navegador del usuario.
VITE_API_URL=http://TU_SERVIDOR:3000/api

# Dirección pública del frontend, para que la API acepte sus peticiones (CORS).
CORS_ORIGIN=http://TU_SERVIDOR:8080

# Cámbialo a false para no crear las cuentas de prueba con contraseñas conocidas.
SEED_DEMO=false
```

Luego:

```bash
docker compose up -d --build
```

Como `SEED_DEMO=false` no crea cuentas, la primera cuenta de administrador tienes que crearla tú. Una forma:

1. Regístrate desde la pantalla de registro (eso crea un solicitante).
2. Conviértelo en administrador con este comando, cambiando el correo por el tuyo:

```bash
docker exec unihelp_postgres psql -U unihelp_user -d unihelp_db -c "UPDATE users SET role='ADMIN' WHERE email='tu-correo@ejemplo.edu';"
```

Desde ese momento, el administrador da de alta a técnicos y otros administradores en la sección *Usuarios*.

> `VITE_API_URL` se incorpora al frontend al momento de compilarlo. Si la cambias, reconstruye con `docker compose up -d --build`.

---

## 6. Problemas comunes

| Síntoma | Causa | Solución |
|---|---|---|
| `error during connect` / `Cannot connect to the Docker daemon` | Docker Desktop está cerrado | Ábrelo, espera a que esté listo y repite el comando |
| `P1000: Authentication failed` al migrar | `DATABASE_URL` apunta al puerto 5432 y se conecta a un PostgreSQL instalado en Windows | En `backend/.env` usa `localhost:5433` |
| `Bind for 0.0.0.0:5433 failed: port is already allocated` | Otro programa usa el puerto 5433 | Cambia `"5433:5432"` en `docker-compose.yml` por otro puerto libre (ej. `"5434:5432"`) y ajusta `DATABASE_URL` |
| `EADDRINUSE: address already in use :::3000` | El backend de Docker (u otro proceso) ya ocupa el puerto 3000 | `docker compose stop backend`, o cambia `PORT` en `backend/.env` |
| El login dice *No hay conexión con el servidor* | El backend está apagado o el frontend apunta a otra dirección | Comprueba `http://localhost:3000/api/health`. Si cambiaste el puerto, ajusta `VITE_API_URL` |
| Error de CORS en la consola del navegador | El frontend se abrió desde una dirección que no está en `CORS_ORIGIN` | Agrega esa dirección a `CORS_ORIGIN` (en `backend/.env` o en el `.env` de la raíz si usas Docker) y reinicia el backend |
| Las cuentas de prueba no existen | No se ejecutó el seed | Opción B: `npm run db:seed`. Opción A: revisa que `SEED_DEMO` no esté en `false` y ejecuta `docker compose restart backend` |
| `Error: DATABASE_URL no está definida` | Falta `backend/.env` | Cópialo de `backend/.env.example` (paso 4.2) |
| Quiero empezar con la base de datos vacía | — | `docker compose down -v` y vuelve a levantar |

---

## 7. Mapa del proyecto

```
UniHelp---Proyecto/
├── docker-compose.yml        # Base de datos + API + frontend
├── backend/                  # API NestJS
│   ├── prisma/schema.prisma  # Modelo de datos
│   ├── prisma/migrations/    # Historial de cambios de la base de datos
│   ├── prisma/seed.ts        # Datos de prueba
│   ├── src/auth/             # Login, registro, JWT y permisos por rol
│   ├── src/reports/          # Reportes: reglas de negocio, bitácora, adjuntos
│   ├── src/users/            # Gestión de usuarios (admin)
│   ├── src/catalogs/         # Categorías y ubicaciones
│   ├── src/dashboard/        # Métricas del panel de administración
│   └── test/                 # Pruebas end-to-end
└── frontend/                 # Interfaz React
    └── src/
        ├── pages/            # Pantallas por rol
        ├── components/       # Piezas reutilizables
        ├── context/          # Sesión del usuario
        └── api/              # Cliente HTTP y tipos
```

### Endpoints principales de la API

Todos empiezan con `/api` y, salvo login y registro, requieren el encabezado `Authorization: Bearer <token>`.

| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /auth/register` · `POST /auth/login` | Público | Crear cuenta de solicitante / iniciar sesión |
| `GET /auth/me` | Cualquiera con sesión | Datos del usuario actual |
| `GET /reports` · `GET /reports/:id` | Cualquiera con sesión | Reportes visibles para su rol |
| `POST /reports` | Solicitante, admin | Crear reporte |
| `PATCH /reports/:id/assign` | Admin | Asignar técnico |
| `PATCH /reports/:id/take` | Técnico | Tomar un pendiente sin asignar |
| `PATCH /reports/:id/status` | Técnico asignado, admin | Cambiar estado |
| `PATCH /reports/:id/cancel` | Dueño (solo en Pendiente), admin | Cancelar |
| `PATCH /reports/:id/rate` | Dueño (solo si está Resuelto) | Calificar del 1 al 5 |
| `POST /reports/:id/comments` · `POST /reports/:id/attachments` | Participantes del reporte | Comentar / adjuntar imagen o PDF (máx. 5 MB) |
| `/users`, `/categories`, `/locations`, `/dashboard/stats` | Admin (categorías y ubicaciones se pueden leer con cualquier sesión) | Administración |

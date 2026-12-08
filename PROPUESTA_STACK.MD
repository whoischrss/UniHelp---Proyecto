# Propuesta de Stack Tecnológico - UniHelp

Este documento define y evalúa el stack tecnológico completo para el desarrollo de la aplicación web **UniHelp**, basándose en la arquitectura **Cliente-Servidor por Capas (N-Tier)** seleccionada.

---

## 1. Evaluación de Alternativas Tecnológicas por Capa

### 1.1 Backend: Node.js con Express vs. NestJS vs. Spring Boot
* **Node.js con Express:** Servidor web flexible pero poco estructurado por defecto.
* **NestJS (Recomendado):** Framework backend progresivo sobre Node.js enfocado en TypeScript. Ofrece arquitectura modular estricta por defecto (controladores, servicios, inyección de dependencias), ideal para mantener orden en capas.
* **Spring Boot:** Framework robusto en Java, descartado por mayor verbosidad y curva de aprendizaje alta para tiempos de entrega cortos.
> *Selección:* **NestJS (TypeScript)** por su estructura modular y tipado estricto.

### 1.2 Persistencia: MySQL vs. PostgreSQL
* **MySQL:** Base de datos relacional popular y rápida.
* **PostgreSQL (Recomendado):** Sistema relacional avanzado con excelente soporte ACID, tipos JSON nativos y alta confiabilidad empresarial.
> *Selección:* **PostgreSQL**.

### 1.3 ORM: Prisma vs. Spring Data JPA
* **Prisma (Recomendado):** ORM de próxima generación para Node.js y TypeScript con tipado automático, migraciones intuitivas y esquema declarativo limpio.
> *Selección:* **Prisma**.

### 1.4 Frontend: React vs. Vue vs. JavaScript Puro
* **React (Recomendado) con Vite:** Librería basada en componentes para construir interfaces interactivas con gran ecosistema y manejo de estado robusto para vistas multi-rol.
> *Selección:* **React**.


---

## 2. Seguridad e Infraestructura

### 2.1 Seguridad: JWT + bcrypt
* Autenticación basada en tokens JSON Web Tokens (JWT) y cifrado seguro de contraseñas con bcrypt. Estándar ideal para SPAs y APIs desacopladas con control RBAC.

### 2.2 Infraestructura: Docker y Docker Compose
* **Docker (Recomendado):** Contenedorización para garantizar entornos idénticos de desarrollo y producción. Se descarta Kubernetes por ser exceso de ingeniería para el alcance del proyecto.

---

## 3. Resumen y Tabla del Stack Tecnológico

| Capa / Componente | Tecnología Seleccionada | Justificación Principal |
| :--- | :--- | :--- |
| **Frontend** | React + Vite | Interfaz modular y rápida basada en componentes para los distintos roles. |
| **Backend API** | NestJS (TypeScript) | Arquitectura modular estricta por capas y tipado seguro. |
| **Base de Datos** | PostgreSQL | Base de datos relacional robusta y con gran soporte transaccional. |
| **ORM** | Prisma | Mapeo objeto-relacional tipado con migraciones automáticas. |
| **Seguridad** | JWT + bcrypt | Autenticación basada en tokens y cifrado de credenciales. |
| **Infraestructura** | Docker & Docker Compose | Contenedorización para portabilidad y fácil despliegue. |

---

## 4. Integración de las Tecnologías
1. **Cliente:** React envía peticiones HTTP REST con token Bearer al backend.
2. **Backend:** NestJS intercepta con middlewares de seguridad/RBAC, ejecuta lógica en servicios y usa Prisma.
3. **Persistencia:** Prisma interactúa con PostgreSQL.
4. **Despliegue:** Todo empaquetado y orquestado mediante Docker Compose.

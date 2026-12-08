# Propuesta de Arquitectura de Software - UniHelp

Este documento presenta tres alternativas de arquitectura de software para el desarrollo de la aplicación web **UniHelp**, evaluando sus componentes, comunicación, ventajas, desventajas, complejidad, escalabilidad, necesidades de infraestructura y concluyendo con una recomendación optimizada para un equipo de estudiantes con tiempo limitado.

---

## 1. Alternativa A: Arquitectura Monolítica Modular

### 1.1 Funcionamiento general
La aplicación se construye como una única unidad desplegable (un monolito), pero su código fuente se encuentra estrictamente organizado en módulos independientes y acoplados mediante interfaces claras (módulo de autenticación, reportes, catálogos y dashboard). Todo se ejecuta en un único proceso de servidor y comparte una misma base de datos relacional.

### 1.2 Componentes principales
* **Frontend (Monolítico / SSR):** Interfaz web construida con plantillas del servidor o SPA integrada.
* **Core Backend:** Aplicación backend única que agrupa todos los controladores, servicios y lógica de negocio.
* **Base de Datos Relacional:** PostgreSQL o MySQL.

### 1.3 Comunicación y Características
* Comunicación interna en memoria dentro del mismo proceso del servidor.
* **Ventajas:** Despliegue simple, desarrollo rápido, baja complejidad.
* **Desventajas:** Acoplamiento mayor a largo plazo.
* **Infraestructura:** Un único servidor VPS o servicio de hosting (Render, Railway).

---

## 2. Alternativa B: Arquitectura Cliente-Servidor Organizada por Capas (N-Tier)

### 2.1 Funcionamiento general
Separa claramente la interfaz de usuario (Cliente) de la lógica de negocio (Servidor API) y de la persistencia de datos (Base de Datos). El servidor backend se organiza internamente en capas horizontales: Controladores (Presentación), Servicios (Lógica de Negocio) y Repositorios (Acceso a Datos).

### 2.2 Componentes principales
* **Cliente (Frontend SPA):** React, Vue o Angular que consume datos vía API REST JSON.
* **Servidor API Backend:** Node.js (Express/NestJS) o Python estructurado en capas.
* **Capa de Servicios y Base de Datos:** PostgreSQL.

### 2.3 Comunicación y Características
* Comunicación desacoplada vía solicitudes HTTP (REST API) con JSON.
* **Ventajas:** Excelente separación de responsabilidades, mantenibilidad, el frontend y backend evolucionan de forma independiente.
* **Desventajas:** Requiere manejo de CORS y autenticación por tokens (JWT).
---

## 3. Alternativa C: Arquitectura Basada en Microservicios

### 3.1 Funcionamiento general
La aplicación se descompone en múltiples servicios pequeños e independientes por dominio de negocio (`auth-service`, `reports-service`, `notifications-service`). Cada microservicio posee su propia base de datos o esquema aislado y se comunica a través de red (gRPC o REST).

### 3.2 Componentes principales
* **Frontend SPA + API Gateway:** Punto de entrada único que enruta las peticiones.
* **Microservicios independientes** con bases de datos separadas y broker de mensajes.

### 3.3 Comunicación y Características
* **Ventajas:** Aislamiento total de fallos y escalabilidad independiente por servicio.
* **Desventajas:** **Altísima complejidad operacional y de red** (exceso de ingeniería para UniHelp).
* **Infraestructura:** Orquestador de contenedores (Kubernetes/Docker Swarm), broker de mensajes y múltiples bases de datos.

---

## 4. Diagrama de Arquitectura (Recomendada: Cliente-Servidor por Capas)

```mermaid
graph TD
    subgraph Cliente [Frontend SPA / Navegador Web]
        UI[Vistas / Componentes React o Vue]
        AuthClient[Gestión de Sesión / JWT]
    end

    subgraph ServidorAPI [Backend API REST (Node.js / Express o NestJS)]
        Gateway[Controladores / Rutas Protegidas]
        Middleware[Middleware de Autenticación y RBAC]
        Business[Servicios / Lógica de Negocio]
        DataLayer[Repositorios / ORM]
    end

    subgraph Persistencia [Capa de Datos]
        DB[(Base de Datos Relacional PostgreSQL)]
    end

    UI -->|HTTP / JSON Requests| Gateway
    AuthClient -.->|Token en Headers| Gateway
    Gateway --> Middleware
    Middleware --> Business
    Business --> DataLayer
    DataLayer -->|SQL Queries| DB
```

---

## 5. Recomendación Final para el Proyecto UniHelp

Considerando que el equipo está conformado por **estudiantes** y se cuenta con un **tiempo limitado** para el desarrollo del proyecto, **se recomienda seleccionar la Alternativa B (Arquitectura Cliente-Servidor Organizada por Capas)**.

### Justificación:
1. **Equilibrio ideal:** Permite aplicar buenas prácticas profesionales (separación de responsabilidades, seguridad RBAC, API REST) sin caer en la complejidad extrema de los microservicios.
2. **Curva de aprendizaje manejable:** Facilita dividir tareas entre frontend y backend utilizando tecnologías estándar (React/Vue + Node.js/Python + PostgreSQL).
3. **Calidad académica/empresarial:** Cumple sobradamente con los estándares exigidos para sistemas web profesionales.

* **Infraestructura:** Dos artefactos separados (ej. Vercel para Frontend y Render para Backend) + Base de datos PostgreSQL.

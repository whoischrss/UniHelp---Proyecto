# Documentación de la Tercera Fase - UniHelp

Este documento detalla las actividades, implementaciones y resultados obtenidos durante la **Fase 3: Desarrollo del Frontend (Interfaz de Usuario)** del proyecto **UniHelp**.

---

## Resumen General de la Fase 3
La tercera fase se centró en la construcción de la interfaz de usuario con **React** y **Vite**, proporcionando las vistas necesarias para los tres roles del sistema (Solicitante, Técnico, Administrador). Se integró la comunicación con el API REST del backend desarrollada en la Fase 2, gestionando la autenticación mediante tokens JWT.

---

## Detalle de Tareas Ejecutadas

### TAREA-06: Configuración del Entorno Frontend
* **Objetivo:** Inicializar la SPA y configurar la infraestructura de comunicación.
* **Acciones Realizadas:**
  1.  Inicialización del proyecto con **React + Vite** y **TypeScript**.
  2.  Configuración de `Axios` con interceptores para inyectar automáticamente el JWT en las cabeceras de autorización.
  3.  Implementación de un contexto de autenticación (`AuthContext`) para manejar la sesión global del usuario y el estado de los roles.

### TAREA-07: Desarrollo de Vistas y Componentes Base
* **Objetivo:** Construir los componentes reutilizables y las vistas según los módulos de la matriz de actores.
* **Acciones Realizadas:**
  1.  **Módulo de Autenticación:** Formularios de Login y Registro.
  2.  **Dashboard del Solicitante:** Listado de reportes personales y formulario de creación.
  3.  **Dashboard del Técnico:** Bandeja de entrada de reportes asignados y herramientas de gestión de estado/bitácora.
  4.  **Dashboard del Administrador:** Gestión integral de usuarios, catálogos y métricas generales.
  5.  **Componentes UI:** Implementación de componentes compartidos (Tablas de reportes, Modales de edición, Formularios con validación).

### TAREA-08: Integración Frontend-Backend
* **Objetivo:** Conectar la interfaz con los servicios REST del backend.
* **Acciones Realizadas:**
  1.  Creación de hooks personalizados (`useReports`, `useUsers`) para encapsular las llamadas a la API.
  2.  Validación de vistas protegidas mediante rutas privadas (`PrivateRoutes`) que filtran el acceso según el rol del usuario.

---

## Entregables Generados en la Fase 3
* Carpeta `/frontend`: Aplicación SPA completa.
* `/frontend/src/context/AuthContext.tsx`: Gestor de estado de sesión.
* `/frontend/src/api`: Cliente HTTP configurado.
* Vistas terminadas para cada rol conforme a la `matriz_actores.md`.

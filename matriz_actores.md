# Matriz de Actores, Responsabilidades y Permisos - UniHelp

Este documento define formalmente los actores del sistema **UniHelp**, sus responsabilidades, operaciones permitidas, su relación con los módulos funcionales y los posibles conflictos de permisos detectados para su resolución previa al diseño de arquitectura.

---

## 1. Identificación y Descripción de Actores

### Actores Principales (Usuarios Directos del Sistema)
1. **Solicitante (Docente / Administrativo / Personal Autorizado)**
   * **Descripción:** Usuario final de la institución que experimenta una falla en equipos de cómputo, internet, proyectores, mobiliario o infraestructura y requiere reportarla.
2. **Personal Técnico / Soporte**
   * **Descripción:** Especialista o técnico encargado de atender, diagnosticar, intervenir y resolver las incidencias reportadas.
3. **Administrador del Sistema (Superusuario / Jefe de TI)**
   * **Descripción:** Responsable de la configuración global de la plataforma, gestión de catálogos institucionales, administración de usuarios/roles y supervisión general.

### Actores Secundarios (Sistemas Externos o Actores Indirectos)
4. **Sistema de Notificaciones (Automático)**
   * **Descripción:** Componente interno que despacha correos electrónicos o alertas sobre cambios de estado o asignación de reportes.
5. **Auditor / Directivo (Consulta)**
   * **Descripción:** Rol de solo lectura para revisión de métricas e indicadores de desempeño institucional. *(En el alcance actual, integrado dentro del Administrador o gestionado mediante vistas del Dashboard).*

---

## 2. Matriz de Actores, Responsabilidades y Operaciones

| Actor | Responsabilidades Principales | Operaciones Permitidas | Permisos Requeridos (RBAC) |
| :--- | :--- | :--- | :--- |
| **Solicitante** | • Reportar fallas con precisión.<br>• Adjuntar evidencia (fotos/docs).<br>• Dar seguimiento a sus reportes.<br>• Confirmar solución y calificar servicio. | • Crear reporte<br>• Ver mis reportes<br>• Editar mi reporte (solo estado Pendiente)<br>• Cancelar mi reporte<br>• Comentar en mi reporte<br>• Calificar reporte resuelto | • `report:create`<br>• `report:read:own`<br>• `report:update:own`<br>• `report:cancel:own`<br>• `comment:create`<br>• `report:rate` |
| **Técnico / Soporte** | • Revisar bandeja de pendientes asignados.<br>• Actualizar estados (*En Proceso*, *Resuelto*).<br>• Registrar bitácoras técnicas.<br>• Justificar demoras o cancelaciones. | • Ver reportes asignados<br>• Cambiar estado de reporte<br>• Agregar nota técnica / bitácora<br>• Marcar reporte como resuelto<br>• Adjuntar evidencia técnica | • `report:read:assigned`<br>• `report:update:status`<br>• `log:create`<br>• `report:resolve` |
| **Administrador** | • Gestionar usuarios y asignar roles.<br>• Configurar catálogos (ubicaciones, categorías).<br>• Asignar o reasignar reportes a técnicos.<br>• Monitorear Dashboard y métricas globales. | • CRUD completo de usuarios<br>• CRUD completo de catálogos<br>• Asignar/Reasignar cualquier reporte<br>• Ver todos los reportes institucionales<br>• Ver Dashboard y reportes estadísticos<br>• Borrar/Desactivar registros | • `user:*`<br>• `catalog:*`<br>• `report:*`<br>• `dashboard:read` |

---

## 3. Matriz de Relación Actores vs. Módulos Funcionales

| Módulo Funcional | Solicitante | Técnico / Soporte | Administrador |
| :--- | :---: | :---: | :---: |
| **1. Autenticación y Perfil** | Lectura / Edición Propia | Lectura / Edición Propia | Lectura / Edición Total |
| **2. Gestión de Reportes** | Creación / Lectura Propia | Lectura Asignada / Edición Parcial | Lectura / Escritura / Reasignación Total |
| **3. Asignación y Seguimiento** | Lectura de Bitácora Propia | Escritura de Notas / Bitácoras | Gestión de Asignaciones |
| **4. Catálogos y Ubicaciones** | Sin Acceso | Sin Acceso | Gestión Completa (CRUD) |
| **5. Gestión de Usuarios** | Sin Acceso | Sin Acceso | Gestión Completa (CRUD) |
| **6. Dashboard y Métricas** | Sin Acceso | Sin Acceso / Estadísticas Personales | Dashboard Institucional Completo |

---

## 4. Análisis de Conflictos de Permisos y Responsabilidades

Durante el análisis del sistema, se han identificado los siguientes puntos críticos de conflicto potencial que deben quedar resueltos normativamente antes de pasar a la fase de diseño técnico:

1. **Conflicto de Auto-asignación y Modificación por Técnicos:**
   * *Riesgo:* Que un técnico modifique o cierre reportes que no le han sido asignados o que altere reportes cerrados para ocultar demoras.
   * *Solución (Regla de Arquitectura):* Los endpoints de actualización de estado en la API validarán estrictamente que el `technician_id` del reporte coincida con el ID del usuario autenticado (o que sea Administrador), y prohibirán modificaciones en reportes con estado `Resuelto` o `Cancelado` salvo por intervención administrativa.

2. **Conflicto en la Cancelación de Reportes:**
   * *Riesgo:* Que un solicitante cancele un reporte que ya está siendo atendido presencialmente o con refacciones compradas, generando confusión operativa.
   * *Solución (Regla de Negocio RN-01):* El solicitante solo podrá cancelar su reporte mientras este se encuentre en estado `Pendiente`. Una vez que pase a `En Proceso`, la solicitud de cancelación requerirá aprobación del Administrador o el técnico mediante nota técnica.

3. **Sobrecarga y Centralización del Administrador:**
   * *Riesgo:* Si todas las asignaciones dependen exclusivamente del Administrador, este se convierte en un cuello de botella operativo.
   * *Solución:* Permitir en el diseño del sistema una **auto-asignación controlada** donde los técnicos de un área específica puedan tomar reportes de una bolsa general de pendientes (según su especialidad).

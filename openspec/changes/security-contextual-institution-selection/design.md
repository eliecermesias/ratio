# Design

## Context

La propuesta se integra con `UserActiveContext`, `UserInstitution`, `UserProgram`, `GlobalRole`, `Permission`, `InstitutionalResponsibility` y `ResponsibilityAssignment` ya presentes en el modelo. El shell actual reutiliza `DashboardLayout`, `ResponsiveSidebarFrame` y la navegación dinámica; Configuración ya define rutas, breadcrumbs y patrones de sidebar colapsable y móvil.

## Goals / Non-Goals

**Goals:**

- Resolver y persistir una IES activa antes de servir el espacio académico.
- Separar perfiles, responsabilidades y permisos con mínimo privilegio.
- Permitir consulta de acceso a todos y administración solo por capacidad efectiva.
- Mantener un contexto único para CurricIA y retirar su selector institucional.
- Reutilizar el shell, breadcrumbs, responsive y preferencias de accesibilidad existentes.
- Proveer navegación de Seguridad con Heroicons, rutas activas, colapso, tooltips y móvil.

**Non-Goals:**

- No convertir `SUPERADMIN` o `DEVELOPER` en perfiles institucionales comunes.
- No permitir permisos directos a usuarios como mecanismo normal de autorización.
- No permitir que el cambio de IES salte la autorización del servidor.
- No rediseñar los módulos académicos completos ni crear permisos de negocio que no estén definidos por sus capacidades.

## Decisions

### Modelo de autorización

Mantener roles globales para operaciones de plataforma y agregar perfiles institucionales como agrupadores de responsabilidades. La cadena efectiva será `usuario -> perfil -> responsabilidad -> permiso`, siempre intersectada con institución, alcance y vigencia. Se conserva la asignación directa de responsabilidades únicamente para casos excepcionales y auditados.

Se debe preferir una relación normalizada entre responsabilidades y `Permission` frente al arreglo de códigos como fuente final, conservando una migración compatible durante el despliegue. Esto permite consultar, describir y auditar permisos sin depender de texto libre.

Alternativa descartada: usar el campo `role` de `UserInstitution` como autorización. No permite expresar alcance, vigencia, delegación ni separación entre membresía y permiso.

### Contexto activo

`UserActiveContext` será la fuente de verdad para la IES activa. Después del login, el servidor resolverá las IES elegibles; si hay una se seleccionará automáticamente y si hay varias se mostrará `/seleccionar-ies`. La acción de selección validará pertenencia, estado institucional y modalidad de cuenta antes de persistir, auditar y revalidar el shell.

El selector global será parte del encabezado o menú de cuenta. Los módulos no duplicarán el selector institucional: recibirán la IES del contexto y solo ofrecerán filtros internos, como programas asociados.

Alternativa descartada: guardar la IES únicamente en una cookie o parámetro de URL. No protege Server Actions, APIs ni consultas frente a manipulación.

### Carga de preferencias

La pantalla de selección usará una secuencia de estados accesibles: selección confirmada, validación, carga de preferencias y permisos, preparación del dashboard y listo. La UI deshabilitará la tarjeta y el botón durante la transición, usará `aria-live` para el estado y respetará `prefers-reduced-motion`.

### Sidebar de Seguridad

Se creó una configuración de navegación declarativa con rutas, etiquetas, descripción, permiso requerido, icono Heroicon y estado. `Seguridad` funciona como enlace al dashboard y como grupo expandible; sus subrutas son Usuarios, Perfiles, Responsabilidades, Permisos, Asignaciones y Auditoría. El componente reutiliza el comportamiento de Configuración: sección activa, breadcrumbs, colapso con tooltips, foco visible, panel móvil, backdrop y targets de al menos 44 px.

Las entradas se filtran por capacidades efectivas. `Mi acceso` continúa disponible en la ruta del dashboard de Seguridad, pero no se duplica como subítem. Cuando una entrada sea visible en modo consulta, sus botones administrativos siguen protegidos por Server Actions y autorización del servidor.

Alternativa descartada: duplicar el menú con markup independiente por página. Aumentaría divergencia visual y riesgo de rutas sin protección.

### CurricIA

La página resolverá la institución desde el contexto activo y consultará únicamente programas asociados a esa institución. El programa se mantendrá como selector interno, ordenado alfabéticamente. Si el contexto cambia, se invalidarán datos derivados y se actualizará la página mediante revalidación del servidor.

### Gestión de perfiles y usuarios

Los perfiles institucionales se modelan como catálogos reutilizables por IES y cargo (`RECTOR`, `VICERRECTOR_ACADEMICO`, `DECANO`, `DIRECTOR_PROGRAMA` y `DOCENTE`); no se crea un perfil distinto por usuario. La tabla de usuarios muestra estado configurado/pendiente, permite seleccionar perfiles con casillas precargadas y sincroniza automáticamente las altas y revocaciones.

Un usuario puede tener varios perfiles docentes, pero como máximo un perfil activo cuya responsabilidad no sea `DOCENTE`, y no puede repetir el mismo perfil activo dentro de una IES. Estas reglas se validan en el servicio y mediante índices/restricciones de base de datos.

La tabla incluye búsqueda en vivo por nombre o correo y paginación server-side con tamaños 10, 15, 20 o Todos; el buscador permanece arriba y los controles de cantidad/paginación debajo del grid.

## Estado de implementación — 2026-12-07

- Migraciones de perfiles, contexto y unicidad aplicadas; el seed conserva usuarios y consolida perfiles reutilizables.
- Selector de perfiles con autosave y cierre al seleccionar el segundo perfil implementado.
- Búsqueda rápida, paginación y combo de cantidad implementados.
- Superadministrador mostrado con rol base `No aplica`.
- Breadcrumbs corregidos para mostrar `Inicio > Seguridad > <sección>` sin repetir “Seguridad”.
- Pendiente para la siguiente sesión: revisión funcional visual completa y cierre de las tareas de integración/verificación que siguen marcadas en `tasks.md`.

## Risks / Trade-offs

- [Riesgo] Una sesión puede conservar un contexto vencido o revocado. → Validar `UserActiveContext`, membresía, estado de IES y asignaciones en cada operación sensible; no confiar solo en datos del cliente.
- [Riesgo] La normalización de permisos puede romper responsabilidades sembradas. → Migrar códigos existentes, validar referencias y mantener una fase de compatibilidad antes de retirar el arreglo textual.
- [Riesgo] Un sidebar visible para todos puede sugerir capacidades que no poseen. → Usar labels de solo consulta/no disponible y proteger cada mutación en el servidor.
- [Riesgo] El cambio de IES deja componentes con datos de la IES anterior. → Revalidar rutas, invalidar cachés y resetear filtros de programa al cambiar el contexto.
- [Riesgo] Animaciones afectan a personas con movimiento reducido. → Mantener estados de progreso sin movimiento esencial y aplicar la preferencia de accesibilidad.

## Migration Plan

1. Crear el catálogo de permisos, perfiles y responsabilidades, y mapear las responsabilidades existentes.
2. Añadir relaciones normalizadas y asignaciones de perfiles sin retirar todavía las rutas actuales.
3. Implementar resolución y selección de contexto activo con auditoría y pruebas multi-IES.
4. Integrar la navegación de Seguridad y sus estados de capacidad en el shell.
5. Retirar el selector institucional de CurricIA después de validar la nueva fuente de contexto.
6. Habilitar enforcement por fases y conservar rollback de UI sin restaurar permisos implícitos.

Rollback: desactivar la entrada administrativa y dirigir a la pantalla de contexto existente, manteniendo las validaciones del servidor y sin borrar asignaciones ni auditoría.

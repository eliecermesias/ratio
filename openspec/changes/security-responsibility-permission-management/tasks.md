# Tasks

## 1. Modelo y migración de responsabilidades

- [x] 1.1 Reemplazar el código enum de `InstitutionalResponsibility` por un código de texto normalizado y agregar estado activo/inactivo; verificar `prisma validate`, índices y migración reversible.
- [x] 1.2 Migrar responsabilidades canónicas y códigos existentes sin duplicados; verificar que perfiles, asignaciones y auditoría conserven sus relaciones.
- [x] 1.3 Normalizar el arreglo legacy `permissions` hacia `ResponsibilityPermission` y actualizar la resolución de capacidades para ignorar la fuente legacy; verificar equivalencia de permisos antes y después.

## 2. Servicios y autorización del servidor

- [x] 2.1 Implementar servicios de crear, editar, activar/desactivar y consultar responsabilidades con validación de código, dependencias y alcance de IES; verificar errores para duplicados, registros inactivos y relaciones existentes.
- [x] 2.2 Implementar sincronización transaccional de permisos por responsabilidad usando el catálogo de permisos y filtros por módulo; verificar unicidad, altas, retiros y rechazo de permisos inexistentes.
- [x] 2.3 Implementar sincronización transaccional de responsabilidades por perfil institucional, sin modificar asignaciones de usuarios y excluyendo perfiles de plataforma; verificar precarga, duplicados y perfil sin responsabilidades.
- [x] 2.4 Auditar todas las mutaciones con actor, IES, responsabilidad, perfil, permisos agregados/retiros y resultado; verificar que no se registren secretos ni datos fuera del alcance.
- [x] 2.5 Verificar autorización negativa en Server Actions para usuario de solo lectura, IES manipulada, responsabilidad fuera de alcance y permisos directos sin responsabilidad; agregar pruebas unitarias de no elevación.

## 3. Gestión de responsabilidades y permisos

- [x] 3.1 Construir `table-grid` de responsabilidades con búsqueda, filtros por estado/módulo, paginación y acciones inline; verificar estados de solo consulta, pendiente y no disponible.
- [x] 3.2 Crear modal accesible para alta y edición con validación cercana a cada campo, prevención de doble envío, foco inicial y retorno de foco; verificar teclado, Escape y mensajes de error.
- [x] 3.3 Crear selector de permisos con checkboxes filtrables por módulo y búsqueda, selección precargada y contador de cambios; verificar que el guardado muestre progreso y resultado.
- [x] 3.4 Implementar activar/desactivar con confirmación, explicación de dependencias y estado visible en la tabla; verificar que la desactivación no borre historial ni relaciones.
- [x] 3.5 Aplicar criterios UI/UX de iconos Heroicons, targets táctiles, foco visible, contraste y `prefers-reduced-motion`; verificar en 375 px, escritorio y orientación horizontal.

## 4. Edición de perfiles

- [x] 4.1 Añadir acción Editar responsabilidades a cada perfil institucional y abrir modal con checkboxes precargados y filtro de búsqueda; verificar que perfiles de plataforma sean solo consulta.
- [x] 4.2 Actualizar el estado de la tabla después de guardar el perfil y conservar las asignaciones de usuarios; verificar revalidación, cierre correcto y ausencia de datos obsoletos.

## 5. Verificación y documentación

- [x] 5.1 Agregar pruebas de integración para CRUD, relaciones, auditoría, multi-IES, desactivación segura y resolución de capacidades; verificar escenarios de administrador institucional y superadministrador.
- [x] 5.2 Agregar pruebas de interfaz/accesibilidad para tabla, modal, filtros, checkboxes, foco, teclado y reduced motion; verificar todos los controles de solo consulta.
- [x] 5.3 Actualizar documentación del contrato de Seguridad y ejecutar `npx tsc --noEmit`, `npm run lint`, suite relevante y `openspec validate --changes security-responsibility-permission-management --strict`.

## Workflow follow-up

- Archivar el cambio después de aprobar la revisión funcional, visual y de seguridad.

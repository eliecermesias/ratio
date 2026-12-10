# Design

## Context

El modelo actual ya dispone de `Permission`, `InstitutionalResponsibility`, `ResponsibilityPermission`, `SecurityProfile` y `ProfileResponsibility`. La pantalla de Seguridad consulta responsabilidades y permisos, mientras que la composición de capacidades ya recorre las relaciones normalizadas. El arreglo `InstitutionalResponsibility.permissions` y el enum `ResponsibilityCode` son restricciones heredadas que deben dejar de limitar la administración.

## Goals / Non-Goals

**Goals:**

- Hacer editable el catálogo de responsabilidades en el contexto de la IES activa.
- Mantener `ResponsibilityPermission` como única fuente operativa de permisos.
- Editar las responsabilidades que componen un perfil sin tocar directamente usuarios.
- Conservar integridad referencial, auditoría y reglas de mínimo privilegio.
- Entregar una interacción de tabla, modal y checkboxes usable por teclado y lector de pantalla.

**Non-Goals:**

- No permitir permisos directos sobre usuarios o perfiles.
- No cambiar la regla de máximo un perfil no docente por usuario.
- No borrar físicamente responsabilidades con historial o relaciones.
- No alterar las asignaciones vigentes de usuarios al editar un perfil.

## Decisions

### Código flexible con catálogo canónico

Cambiar el código persistido de responsabilidad a `String` única y normalizada. Los cargos actuales se conservan como registros canónicos; las IES pueden agregar códigos personalizados en mayúsculas, con guion bajo y longitud limitada. Se elige esta opción sobre ampliar el enum porque las IES pueden tener nomenclaturas propias.

### Estado activo en lugar de borrado físico

Agregar estado o indicador de actividad a la responsabilidad. Desactivar impide nuevas asociaciones y la resolución de capacidades, pero conserva perfiles, asignaciones y auditoría. El borrado físico solo será posible para un registro sin dependencias y quedará protegido por la misma autorización.

### Server Actions transaccionales

Cada mutación validará actor, permiso de gestión, IES activa, unicidad y relaciones existentes antes de ejecutar una transacción. El cambio de permisos de una responsabilidad y el cambio de responsabilidades de un perfil se guardarán con reconciliación de relaciones, claves únicas y un evento de auditoría que registre altas y retiros sin secretos.

### Tabla y modal con estado local explícito

La tabla tendrá búsqueda rápida, estado, módulo y paginación. Crear y editar usarán un modal accesible con foco inicial, cancelación por Escape, foco devuelto al disparador y mensajes junto a los campos. Los permisos se mostrarán en un panel de checkboxes filtrable por módulo, con los valores actuales precargados. El guardado será explícito y bloqueará doble envío.

### Edición de perfiles por responsabilidades

Cada perfil institucional tendrá una acción Editar responsabilidades. El modal cargará las responsabilidades activas permitidas para la IES, marcará las existentes y sincronizará `ProfileResponsibility`. Los perfiles de plataforma quedarán solo para consulta desde este flujo.

### Fuente única de permisos

La lectura de capacidades ignorará el arreglo legado `permissions` y usará exclusivamente `ResponsibilityPermission`. La migración copiará valores legacy al vínculo normalizado cuando falten y luego dejará el arreglo fuera del contrato operativo; su eliminación física podrá hacerse en una migración posterior si otros consumidores ya no lo referencian.

## Risks / Trade-offs

- [Riesgo] Cambiar un enum usado por datos históricos puede fallar en despliegue → [Mitigación] migrar primero a texto, conservar códigos actuales y validar duplicados antes de retirar el enum.
- [Riesgo] Desactivar una responsabilidad puede cambiar capacidades efectivas → [Mitigación] advertencia explícita, auditoría y vista de dependencias antes de confirmar.
- [Riesgo] Dos administradores editan las mismas relaciones → [Mitigación] transacciones serializables, claves únicas y revalidación del estado al guardar.
- [Riesgo] Checkboxes con muchos permisos generan una modal extensa → [Mitigación] filtros por módulo, búsqueda, agrupación colapsable y paginación visual si el catálogo crece.
- [Riesgo] La UI puede parecer editable a usuarios de solo lectura → [Mitigación] controles nativos deshabilitados, mensaje cercano y enforcement idéntico en Server Actions.

## Migration Plan

1. Crear migración reversible para convertir el código de responsabilidad a texto y agregar estado activo.
2. Normalizar permisos desde el arreglo legacy hacia `ResponsibilityPermission`, sin duplicar vínculos.
3. Actualizar servicios de resolución y autorización para filtrar responsabilidades activas.
4. Implementar Server Actions, auditoría y pantallas de responsabilidades, permisos y edición de perfiles.
5. Ejecutar pruebas de integridad, autorización, multi-IES y UI/accesibilidad.
6. Rollback: restaurar el tipo de código y la lectura legacy solo si no existen códigos personalizados; nunca eliminar la auditoría ni las relaciones normalizadas.

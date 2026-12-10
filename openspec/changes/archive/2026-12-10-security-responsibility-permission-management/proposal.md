# Proposal

## Why

La plataforma ya calcula capacidades mediante permisos asociados a responsabilidades, pero el módulo Seguridad todavía expone responsabilidades y permisos como catálogos de solo consulta. Esto obliga a modificar datos fuera del flujo administrativo y deja incompleta la cadena `permiso → responsabilidad → perfil → usuario`.

## What Changes

- Crear un CRUD administrativo de responsabilidades dentro de la IES activa, con `table-grid` editable y modal para alta y edición.
- Permitir activar, desactivar y consultar responsabilidades sin eliminar registros que tengan historial, perfiles o asignaciones.
- Asociar permisos a responsabilidades mediante checkboxes filtrables por módulo, con selección precargada y guardado auditable.
- Permitir editar cada perfil para agregar o retirar responsabilidades mediante checkboxes precargados.
- Habilitar responsabilidades personalizadas con códigos únicos de texto, conservando los cargos canónicos existentes.
- Retirar el arreglo legado `permissions` como fuente operativa y usar exclusivamente las relaciones normalizadas.
- Proteger todas las mutaciones con `security.responsibilities.manage`, alcance de IES activa y rechazo en Server Action aunque se manipule la UI.
- Auditar creación, edición, activación, desactivación y cambios de relaciones.

## Capabilities

### New Capabilities

- `security-responsibility-management`: administración de responsabilidades, permisos asociados y edición de responsabilidades dentro de perfiles.

### Modified Capabilities

- Ninguna.

## Impact

- Prisma schema y migración para reemplazar el código restringido por enum y conservar compatibilidad con responsabilidades existentes.
- Servicios y Server Actions de Seguridad, incluyendo validación de alcance y auditoría.
- Rutas `/seguridad/responsabilidades`, `/seguridad/permisos` y `/seguridad/perfiles`.
- Componentes de tabla editable, modal, filtros por módulo y selección múltiple.
- Pruebas unitarias, de autorización, de integración y de accesibilidad.

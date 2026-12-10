# Proposal

## Why

CurricIA ya protege por IES, pero no expresa el alcance organizacional real de los cargos académicos. Un director debe trabajar únicamente sobre su programa y un decano únicamente sobre los programas de su facultad; tratarlos como usuarios institucionales completos rompe el principio de mínimo privilegio.

## What Changes

- Incorporar facultades académicas pertenecientes a una IES y permitir asociar programas a una facultad.
- Interpretar las asignaciones `PROGRAM` del director como el conjunto de programas que puede consultar y editar.
- Interpretar las asignaciones `FACULTY` del decano como el conjunto de programas asociados a su facultad.
- Mantener alcance institucional completo para rector y vicerrector académico.
- Exponer facultades y programas como opciones de alcance al asignar perfiles desde Seguridad.
- Mantener la autorización del servidor alineada con los filtros visibles de CurricIA y auditar los accesos permitidos o denegados.

## Capabilities

### New Capabilities

- `curricia-organizational-scope`: Alcance curricular por IES, facultad y programa para consulta y edición de mallas.

### Modified Capabilities

- Ninguna.

## Impact

- Prisma y PostgreSQL: nueva entidad de facultad y relación opcional programa-facultad.
- Seguridad: asignaciones de perfil con alcance `FACULTY` o `PROGRAM`.
- CurricIA: selección de programas y autorización de lectura/edición por alcance organizacional.
- Verificación: migración de base de datos, comprobación de tipos, lint, pruebas de interfaz e integración de CurricIA.

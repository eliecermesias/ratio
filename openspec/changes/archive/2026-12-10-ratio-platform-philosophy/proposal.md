# Proposal

## Why

RATIO actualmente puede interpretar la asociación de una persona con una IES o un programa como si fuera autorización suficiente para consultar o modificar información académica. Esto mezcla catálogo personal, membresía, responsabilidad, alcance y permiso, y permite que una persona vinculada a varias IES herede capacidades de una institución en otra. El cambio es necesario antes de extender CurricIA y los módulos docentes para garantizar aislamiento multi-tenant, mínimo privilegio y trazabilidad institucional.

## What Changes

- **BREAKING** Separar identidad, membresía institucional, responsabilidad, alcance organizacional y permiso efectivo como capas distintas de autorización.
- Introducir un contexto institucional verificable por solicitud sensible: usuario, IES activa, responsabilidad vigente y alcance aplicable.
- Convertir la autorización en denegación por defecto; `UserInstitution`, `UserProgram`, el cargo declarado y la institución seleccionada no concederán por sí solos acceso curricular.
- Introducir asignaciones explícitas de responsabilidades institucionales y una entidad separada para asignaciones docentes por curso, grupo y período.
- Mantener el catálogo oficial MEN/SNIES separado de la operación institucional. En la primera evolución se conservará `AcademicProgramCatalogEntry` como registro oficial enlazado a la operación curricular, con validación estricta de pertenencia IES-programa; una entidad `InstitutionalProgram` queda como opción futura si la configuración institucional supera las capacidades del catálogo.
- Restringir CurricIA a autoría, revisión, aprobación y publicación según responsabilidad y alcance; permitir al docente solo consulta vigente autorizada, salvo asignación adicional explícita.
- Hacer que PlaneaIA gestione la asignación docente sin modificar la estructura curricular fuente.
- Aplicar el contrato de contexto a páginas, Server Actions, APIs, búsquedas, archivos, exportaciones y servicios de IA; cambiar de IES debe invalidar permisos y datos del contexto anterior.
- Extender auditoría y migración para registrar actor, IES, responsabilidad, alcance, recurso, acción, resultado y motivo cuando corresponda, incluyendo rechazos y accesos entre IES.
- **BREAKING** Revisar navegación y visibilidad de módulos para depender de capacidades efectivas, manteniendo la autorización definitiva en servidor.

## Capabilities

### New Capabilities

- `institutional-authorization-context`: Resolver y validar el contexto institucional, responsabilidades, alcances, permisos efectivos, denegación por defecto y aislamiento entre IES.
- `responsibility-assignments`: Administrar responsabilidades institucionales con vigencia y alcance explícito, diferenciándolas de membresías y selecciones personales.
- `teaching-assignments`: Representar asignaciones docentes a programa, curso, grupo y período para el consumo operativo de PlaneaIA y módulos docentes.

### Modified Capabilities

- `institution-management`: Cambiar el significado de vínculos personales para que sean membresía/contexto y no autorización curricular implícita; conservar separado el catálogo oficial.
- `curricular-context-contract`: Exigir responsabilidad, alcance y permiso efectivos además de IES, programa y recurso; aplicar el contrato a consumidores de IA y accesos directos.
- `curricular-map`: Hacer que la malla pertenezca al programa institucional y que sus operaciones de autoría, revisión y publicación requieran asignación explícita.
- `course-curricular-documents`: Aplicar autorización por responsabilidad y alcance a documentos, estados, versiones, reemplazos y trazabilidad.

## Impact

- Prisma y migraciones: nuevas entidades/catálogos de responsabilidades, alcances y asignaciones docentes; restricciones de pertenencia IES-programa y vigencia.
- Autenticación, sesión y contexto activo: resolución por solicitud, invalidación al cambiar de IES y separación entre selección personal y permiso.
- Repositorios, servicios y rutas de `src/app/curricia`, configuración institucional, APIs, archivos, exportaciones y conexiones de IA.
- Navegación dinámica y controles de interfaz: visibilidad contextual, estados de acceso denegado y equivalentes accesibles; la UI no sustituye controles de servidor.
- Auditoría, migración de datos existentes y pruebas unitarias, de integración, interfaz y aislamiento multi-IES.

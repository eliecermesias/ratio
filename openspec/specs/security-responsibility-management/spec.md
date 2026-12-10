# security-responsibility-management Specification

## Purpose

Permite administrar responsabilidades institucionales y sus permisos de forma segura, auditable y reutilizable dentro de perfiles, manteniendo la cadena de autorización sin permisos implícitos ni duplicados.

## Requirements

### Requirement: CRUD de responsabilidades con baja segura

El sistema MUST mostrar las responsabilidades en una tabla editable con búsqueda, estado y acciones de crear, editar y activar/desactivar dentro del alcance de la IES activa.

#### Scenario: Crear responsabilidad personalizada
- **WHEN** un administrador autorizado registra código, nombre, descripción y estado válido
- **THEN** el sistema crea una responsabilidad con código único, la audita y la muestra en la tabla.

#### Scenario: Editar responsabilidad
- **WHEN** un administrador autorizado abre la edición inline o modal y guarda cambios válidos
- **THEN** el sistema actualiza nombre, descripción y metadatos permitidos sin cambiar las asignaciones históricas.

#### Scenario: Desactivar responsabilidad usada
- **WHEN** una responsabilidad tiene perfiles o asignaciones relacionadas y el administrador solicita eliminarla
- **THEN** el sistema rechaza el borrado físico y ofrece desactivarla, conservando relaciones e historial.

### Requirement: Permisos asociados exclusivamente a responsabilidades

El sistema MUST permitir seleccionar permisos del catálogo mediante checkboxes filtrables por módulo, mostrar las selecciones existentes y resolver capacidades únicamente desde estas relaciones normalizadas.

#### Scenario: Asignar permisos filtrados
- **WHEN** el administrador filtra el catálogo por módulo y marca o desmarca permisos
- **THEN** el sistema guarda la relación responsabilidad-permiso, actualiza la vista y registra el cambio en auditoría.

#### Scenario: Evitar permisos huérfanos
- **WHEN** se intenta conceder una capacidad a un usuario o perfil sin una responsabilidad asociada
- **THEN** el Server Action rechaza la operación y no crea una autorización directa.

### Requirement: Edición de responsabilidades en perfiles

El sistema MUST permitir editar un perfil institucional mediante una selección de responsabilidades precargada, con búsqueda, cambios explícitos y validación de pertenencia a la IES.

#### Scenario: Actualizar responsabilidades del perfil
- **WHEN** el administrador autorizado abre un perfil y modifica sus checkboxes
- **THEN** el sistema sincroniza las relaciones sin duplicados, audita altas y retiros, y conserva las asignaciones de usuarios al perfil.

#### Scenario: Perfil sin responsabilidades
- **WHEN** se intenta guardar un perfil institucional sin responsabilidades
- **THEN** el sistema muestra un error junto al control y rechaza la mutación.

### Requirement: Autorización, alcance y estados de interfaz

El sistema MUST ocultar o deshabilitar mutaciones para usuarios sin `security.responsibilities.manage` y MUST volver a validar actor, IES activa, alcance y estado en el servidor.

#### Scenario: Usuario en solo consulta
- **WHEN** un usuario solo tiene permiso de lectura sobre responsabilidades
- **THEN** puede consultar la tabla y los vínculos, pero no puede activar controles de edición ni ejecutar mutaciones.

#### Scenario: Manipulación de la petición
- **WHEN** una petición altera el identificador de IES, responsabilidad o permiso fuera del alcance autorizado
- **THEN** el Server Action rechaza la operación, registra el resultado denegado y no modifica datos.

### Requirement: Feedback accesible de edición

El sistema MUST mantener foco visible, mensajes de error junto al campo, estado de guardado, prevención de doble envío y una transición de modal compatible con `prefers-reduced-motion`.

#### Scenario: Guardado en curso
- **WHEN** el administrador confirma una edición
- **THEN** el control se deshabilita, comunica progreso y anuncia éxito o error sin perder los valores no guardados.

#### Scenario: Navegación por teclado
- **WHEN** una persona usa teclado o lector de pantalla en la tabla, modal y checkboxes
- **THEN** puede abrir, editar, cancelar y guardar en un orden lógico con nombres accesibles.

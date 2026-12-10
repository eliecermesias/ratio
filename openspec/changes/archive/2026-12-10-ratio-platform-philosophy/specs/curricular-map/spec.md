# Spec Delta

## MODIFIED Requirements

### Requirement: Malla curricular por programa
El sistema MUST construir cada malla para un programa operativo perteneciente a una IES y MUST autorizar su consulta o modificación mediante responsabilidad y alcance explícitos, sin asociarla a la selección personal del usuario.

#### Scenario: Iniciar una malla vacía
- **WHEN** una persona con responsabilidad curricular compatible abre la malla de un programa sin cursos
- **THEN** el sistema muestra la grilla completa de períodos definida en Configuración y permite agregar un curso dentro de ese programa

#### Scenario: Aislamiento de la malla
- **WHEN** una persona solicita la malla de un programa de otra IES, no asignado o fuera de su alcance
- **THEN** el sistema rechaza la operación sin revelar cursos, relaciones ni documentos del alcance ajeno

#### Scenario: Docente consulta sin autoría
- **WHEN** un docente con DOCENTE vigente o una asignación docente vigente consulta una malla autorizada
- **THEN** recibe la versión vigente autorizada en modo consulta y no obtiene permisos de edición por esa asignación

### Requirement: Versionamiento de la malla
El sistema MUST guardar la malla como borrador versionable y exigir permisos separados para editar, revisar, aprobar y publicar según la responsabilidad y el alcance institucional.

#### Scenario: Publicar una malla
- **WHEN** una persona con permiso de aprobación o publicación dentro del programa aprueba una versión completa de la malla
- **THEN** el sistema la marca como vigente y conserva la versión anterior como historial de solo lectura con actor y contexto auditables

#### Scenario: Docente intenta publicar
- **WHEN** un docente asignado a un curso intenta aprobar o publicar una malla
- **THEN** el sistema rechaza la operación salvo que también tenga una responsabilidad explícita que incluya ese permiso

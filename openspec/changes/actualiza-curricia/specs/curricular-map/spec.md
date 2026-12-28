# Spec Delta

## ADDED Requirements

### Requirement: Documentar una malla existente
El sistema MUST permitir registrar una malla ya construida como existente, indicando su fuente, versión, responsable y estado de validación.

#### Scenario: Registrar malla previamente creada
- **WHEN** una persona autorizada indica que la malla del programa ya existe
- **THEN** CurricIA crea un registro documental de la malla sin exigir importación automática de archivos

### Requirement: Validar malla contra el marco curricular
El sistema MUST permitir revisar la correspondencia entre cursos de la malla, competencias, objetivos y RA del programa.

#### Scenario: Documentar una malla existente
- **WHEN** una persona revisa una malla previamente creada
- **THEN** puede marcar cursos y relaciones como documentados, pendientes o no aplicables y conservar observaciones de validación

### Requirement: Estado documental de la malla
El sistema MUST conservar el estado de documentación, validación y publicación de la malla separado de la posición de sus cursos.

#### Scenario: Malla pendiente de documentación
- **WHEN** una malla existente no tiene validada toda su trazabilidad curricular
- **THEN** puede permanecer operativa como borrador documentado sin mostrarse como marco curricular aprobado

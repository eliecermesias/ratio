# course-curricular-documents Specification

## Purpose

Permite crear y administrar el documento curricular de cada curso, respetando la nomenclatura de la IES y conservando sus estados, versiones, relaciones académicas e historial.

## Requirements

### Requirement: Nomenclatura institucional del documento
El sistema MUST tratar microcurrículo, programa analítico, plan de curso y plan de clase como nombres configurables de un único documento curricular de curso.

#### Scenario: Mostrar el nombre de la IES
- **WHEN** una persona abre la autoría de documentos de curso
- **THEN** el sistema muestra la etiqueta configurada por la IES sin crear tipos de documento duplicados

### Requirement: Crear documento por curso y período académico
El sistema MUST permitir crear documentos únicamente a personas con responsabilidad curricular y alcance sobre el programa y curso, asociándolos al curso, programa, malla y período de la misma IES.

#### Scenario: Crear documento de curso
- **WHEN** una persona autorizada selecciona un curso de la malla y un período académico dentro de su alcance
- **THEN** el sistema crea un documento en estado `Borrador` asociado al curso, programa, malla, IES y período

#### Scenario: Docente intenta crear documento
- **WHEN** un docente tiene una asignación al curso pero no responsabilidad de autoría curricular
- **THEN** el sistema rechaza la creación y conserva la posibilidad de consulta vigente autorizada

#### Scenario: Crear otro documento para el mismo curso
- **WHEN** una persona con permiso inicia un nuevo período o ciclo de autoría para el mismo curso
- **THEN** el sistema permite crear otro documento sin sobrescribir el contenido histórico y registra el contexto efectivo

### Requirement: Estados del documento
El sistema MUST gestionar los estados `Borrador`, `En revisión`, `Aprobado`, `Vigente`, `Obsoleto` y `Archivado`, exigiendo permisos específicos para cada transición.

#### Scenario: Avanzar un documento
- **WHEN** una persona con permiso de transición ejecuta una transición válida dentro de su alcance
- **THEN** el sistema cambia el estado, registra actor, institución, responsabilidad, fecha y observación, y conserva el historial

#### Scenario: Archivar contenido obsoleto
- **WHEN** una persona autorizada archiva un documento obsoleto
- **THEN** el sistema lo retira de vistas operativas, conserva su trazabilidad y bloquea su edición

#### Scenario: Transición sin permiso
- **WHEN** un docente o responsable fuera del alcance intenta aprobar o publicar un documento
- **THEN** el sistema rechaza la transición sin modificar el documento

### Requirement: Contenido curricular trazable
El sistema MUST permitir relacionar el documento con competencias, OA, RA, contenidos, actividades, evidencias, evaluación, bibliografía y criterios de marcos activos.

#### Scenario: Relacionar RA y evidencias
- **WHEN** una persona edita un documento de curso
- **THEN** puede seleccionar RA autorizados y asociar evidencias y actividades que permitan verificar su cobertura

#### Scenario: Marco ABET activo
- **WHEN** el programa tiene un marco ABET u otro marco activo
- **THEN** el documento puede relacionarse con sus criterios sin reemplazar la nomenclatura propia de la IES

### Requirement: Historial de reemplazos
El sistema MUST conservar la relación de reemplazo y exigir que la creación y publicación del reemplazo se ejecuten dentro del mismo programa institucional y con permisos compatibles.

#### Scenario: Publicar reemplazo
- **WHEN** un documento nuevo relacionado como reemplazo alcanza `Vigente` mediante una transición autorizada
- **THEN** el documento anterior pasa a `Obsoleto`, muestra el enlace al reemplazo y conserva sus contenidos en modo lectura

#### Scenario: Reemplazo entre IES
- **WHEN** una solicitud intenta relacionar documentos de programas o IES distintas
- **THEN** el sistema rechaza la relación y no revela ni modifica los documentos involucrados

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
El sistema MUST permitir crear uno o muchos documentos curriculares para un curso, programa y período académico.

#### Scenario: Crear documento de curso
- **WHEN** una persona autorizada selecciona un curso de la malla y un período académico
- **THEN** el sistema crea un documento en estado `Borrador` asociado al curso, programa, malla y período

#### Scenario: Crear otro documento para el mismo curso
- **WHEN** una persona inicia un nuevo período o ciclo de autoría para el mismo curso
- **THEN** el sistema permite crear otro documento sin sobrescribir el contenido histórico

### Requirement: Estados del documento
El sistema MUST gestionar los estados `Borrador`, `En revisión`, `Aprobado`, `Vigente`, `Obsoleto` y `Archivado`.

#### Scenario: Avanzar un documento
- **WHEN** una persona con permiso ejecuta una transición válida
- **THEN** el sistema cambia el estado, registra actor, fecha y observación, y conserva el historial

#### Scenario: Archivar contenido obsoleto
- **WHEN** una persona autorizada archiva un documento obsoleto
- **THEN** el sistema lo retira de las vistas operativas, lo conserva en trazabilidad y bloquea su edición

### Requirement: Contenido curricular trazable
El sistema MUST permitir relacionar el documento con competencias, OA, RA, contenidos, actividades, evidencias, evaluación, bibliografía y criterios de marcos activos.

#### Scenario: Relacionar RA y evidencias
- **WHEN** una persona edita un documento de curso
- **THEN** puede seleccionar RA autorizados y asociar evidencias y actividades que permitan verificar su cobertura

#### Scenario: Marco ABET activo
- **WHEN** el programa tiene un marco ABET u otro marco activo
- **THEN** el documento puede relacionarse con sus criterios sin reemplazar la nomenclatura propia de la IES

### Requirement: Historial de reemplazos
El sistema MUST permitir crear un documento de reemplazo y relacionarlo con el documento que sustituye.

#### Scenario: Publicar reemplazo
- **WHEN** un documento nuevo relacionado como reemplazo alcanza `Vigente`
- **THEN** el documento anterior pasa a `Obsoleto`, muestra el enlace al reemplazo y conserva sus contenidos en modo lectura

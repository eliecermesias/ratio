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

El sistema MUST permitir relacionar el documento con PEO, OA, competencias, RA, criterios de marcos externos, contenidos, actividades, evidencias, evaluación, bibliografía y criterios de dominio, conservando origen y versión de cada referencia.

#### Scenario: Relacionar RA y evidencias

- **WHEN** una persona edita un documento de curso
- **THEN** puede seleccionar RA autorizados y asociar evidencias y actividades que permitan verificar su cobertura, manteniendo sus identificadores y versiones

#### Scenario: Marco ABET activo

- **WHEN** el programa tiene un marco ABET u otro marco externo activo relacionado con sus RA
- **THEN** el documento puede mostrar sus criterios y relaciones sin reemplazar la nomenclatura propia de la IES ni permitir editar el contenido fuente externo

#### Scenario: Relación fuera de alcance

- **WHEN** una persona intenta relacionar un documento con una referencia de otra IES, programa o versión no autorizada
- **THEN** el sistema rechaza la relación y conserva intacto el documento

#### Scenario: Publicar con referencias versionadas

- **WHEN** un documento alcanza el estado vigente
- **THEN** conserva las versiones de PEO, OA, competencias, RA, marcos, actividades y relaciones utilizadas en esa publicación

### Requirement: Historial de reemplazos
El sistema MUST conservar la relación de reemplazo y exigir que la creación y publicación del reemplazo se ejecuten dentro del mismo programa institucional y con permisos compatibles.

#### Scenario: Publicar reemplazo
- **WHEN** un documento nuevo relacionado como reemplazo alcanza `Vigente` mediante una transición autorizada
- **THEN** el documento anterior pasa a `Obsoleto`, muestra el enlace al reemplazo y conserva sus contenidos en modo lectura

#### Scenario: Reemplazo entre IES
- **WHEN** una solicitud intenta relacionar documentos de programas o IES distintas
- **THEN** el sistema rechaza la relación y no revela ni modifica los documentos involucrados

### Requirement: Renderizar la agenda completa y trazable

El documento y el PDF MUST renderizar la agenda únicamente cuando esté habilitada y configurada para el programa, incluyendo estrategias completas como lista no numerada, objetivos y relaciones C/RA, recursos, acompañamiento presencial, horas de acompañamiento presencial, acompañamiento independiente y horas de acompañamiento independiente.

#### Scenario: Agenda con estrategias

- **WHEN** una fila de agenda tiene una o más estrategias configuradas
- **THEN** el documento muestra sus nombres completos como viñetas y conserva el orden de la agenda

#### Scenario: Agenda con dedicación diferenciada

- **WHEN** una fila de agenda tiene horas presenciales e independientes
- **THEN** el documento muestra ambos valores en columnas separadas y no los combina en una sola dedicación

#### Scenario: Elemento no configurado

- **WHEN** la agenda no está habilitada o no tiene contenido configurado
- **THEN** el documento y el PDF omiten la sección sin mostrar una tabla vacía

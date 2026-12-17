# Spec Delta

## MODIFIED Requirements

### Requirement: Referenciar sin duplicar información curricular

El sistema MUST resolver competencias, objetivos, resultados de aprendizaje y criterios de marcos externos desde el catálogo curricular autorizado, sin copiar sus textos como datos editables propios de SyllabIA.

#### Scenario: Consultar elementos de CurricIA

- **WHEN** una persona autorizada consulta una definición
- **THEN** el sistema muestra PEO, OA, competencias, RA y criterios externos mediante referencias a la versión autorizada, indicando su origen y estado

#### Scenario: Mostrar criterio ABET asociado

- **WHEN** un criterio ABET está relacionado con un RA aplicable al curso
- **THEN** SyllabIA lo muestra en el syllabus junto con el RA relacionado, el identificador del marco y su versión, en modo solo lectura

#### Scenario: Intentar modificar un elemento fuente

- **WHEN** una persona intenta alterar o eliminar desde SyllabIA una competencia, objetivo, RA o criterio externo recibido del catálogo curricular
- **THEN** el sistema rechaza la mutación y conserva intacta la fuente

#### Scenario: Fuente actualizada

- **WHEN** el catálogo publica una nueva versión de una referencia relacionada con la definición
- **THEN** SyllabIA conserva la referencia histórica usada y marca la definición como potencialmente desactualizada sin sobrescribirla

#### Scenario: Modal de alineación curricular

- **WHEN** una persona abre la modal de Competencias, CA, RA y relación en SyllabIA
- **THEN** el sistema muestra las referencias y sus versiones en solo lectura y permite editar las relaciones pedagógicas del curso y sus niveles I/R/A dentro del alcance autorizado

#### Scenario: Intentar mutar desde la modal

- **WHEN** una persona intenta modificar el código, texto, origen, versión o contenido fuente de una competencia, CA, RA o criterio ABET desde SyllabIA
- **THEN** el sistema rechaza la mutación, conserva la fuente y permite únicamente cambios sobre la relación pedagógica propia del curso

#### Scenario: Guardar relación pedagógica del curso

- **WHEN** una persona autorizada agrega, cambia o elimina una relación Competencia/CA ↔ RA o un nivel I/R/A en la modal
- **THEN** el sistema guarda el cambio en la versión de SyllabIA, audita la operación y no modifica el catálogo curricular ni el texto fuente

### Requirement: Gestionar contenidos y experiencia formativa propia

El sistema MUST permitir que SyllabIA gestione contenidos, metodologías, actividades, bibliografía y evidencias esperadas propias del curso, manteniendo su trazabilidad hacia referencias curriculares autorizadas y tipos de actividad versionados.

#### Scenario: Editar contenido propio

- **WHEN** una persona con permiso edita la estructura temática o la metodología del curso
- **THEN** el sistema guarda el cambio en SyllabIA y conserva intacta la malla, el catálogo curricular y el documento fuente de CurricIA

#### Scenario: Asociar actividad a un resultado fuente

- **WHEN** una persona agrega una actividad y selecciona un tipo vigente y un resultado de aprendizaje autorizado
- **THEN** el sistema guarda la actividad y la relación mediante identificadores de catálogo sin duplicar la descripción del resultado

#### Scenario: Usar un tipo de actividad desactivado

- **WHEN** una persona intenta usar para un syllabus nuevo un tipo de actividad desactivado
- **THEN** el sistema rechaza la selección, pero conserva el tipo en los syllabi históricos que lo utilizaron

### Requirement: Exponer contratos sin filtrar persistencia

El sistema MUST entregar contratos versionados para la interfaz y consumidores autorizados sin exponer modelos Prisma, secretos, rutas físicas ni documentos históricos no autorizados.

#### Scenario: PlaneaIA consume una definición

- **WHEN** PlaneaIA solicita una definición publicada dentro del contexto autorizado
- **THEN** recibe contenidos, actividades, tipos de actividad y referencias curriculares necesarias, sin recibir la propiedad de los datos fuente

#### Scenario: EvalIA consume criterios de dominio

- **WHEN** EvalIA solicita los criterios de dominio de un curso autorizado
- **THEN** recibe resultados referenciados, criterios observables, actividades y evidencias esperadas para registrar el logro

#### Scenario: Consumidor recibe un criterio externo

- **WHEN** un consumidor autorizado recibe un criterio ABET relacionado con un RA
- **THEN** recibe el identificador, texto, marco, versión y relación sin recibir capacidad para editarlo

## ADDED Requirements

### Requirement: Exponer menú de configuración académica

SyllabIA MUST ofrecer un menú contextual con entradas independientes para PEO, competencias/CA, RA y actividades del programa.

#### Scenario: Abrir configuración del programa
- **WHEN** una persona autorizada selecciona configuración académica desde SyllabIA
- **THEN** puede abrir PEO, competencias/CA, RA o actividades sin navegar a una configuración plana de CurricIA

#### Scenario: Editar referencia propia
- **WHEN** una persona con alcance curricular edita una referencia propia desde el menú
- **THEN** puede cambiar su texto, estado o configuración aplicable y la acción queda auditada dentro de la IES y programa autorizados

#### Scenario: Proteger referencia externa
- **WHEN** una persona intenta editar el texto o metadatos de una referencia ABET desde el menú
- **THEN** el sistema permite como máximo cambiar su aplicabilidad local y rechaza la modificación de código, texto, origen o versión

### Requirement: Asociar el curso con el catálogo completo del programa

La modal de asociación del curso MUST consultar el catálogo curricular activo del programa, no solamente las referencias ya asociadas al documento fuente.

#### Scenario: Seleccionar competencias y RA
- **WHEN** una persona autorizada abre la modal `Competencias, CA, RA y relación I/R/A`
- **THEN** puede seleccionar competencias y RA activos del programa, crear o eliminar pares Competencia/RA y asignar I/R/A por RA

#### Scenario: Programa sin referencias activas
- **WHEN** el programa no tiene competencias o RA activos
- **THEN** la modal muestra el estado vacío y orienta a construir el catálogo desde el menú académico antes de crear asociaciones

### Requirement: Separar objetivos generales y específicos del curso

SyllabIA MUST guardar el objetivo general como texto enriquecido y los objetivos específicos como filas con texto y relación Competencia/RA seleccionable.

#### Scenario: Editar objetivos del curso
- **WHEN** una persona autorizada abre `Objetivos del curso`
- **THEN** puede editar el objetivo general en el editor de texto y agregar, editar o eliminar objetivos específicos en un `table-grid`

#### Scenario: Relacionar objetivo específico
- **WHEN** una persona edita una fila de objetivo específico
- **THEN** puede seleccionar la competencia y el RA relacionados, sin modificar el texto fuente de ninguna referencia

#### Scenario: Documento sin PEO
- **WHEN** el programa no tiene PEO activos
- **THEN** el documento consolidado no renderiza una sección vacía de objetivos educacionales

### Requirement: Separar caracterización y visualización del documento

SyllabIA MUST ofrecer la caracterización editable del curso en una modal independiente por tarjeta y MUST reservar la modal de visualización para el visor PDF del documento generado.

#### Scenario: Editar caracterización

- **WHEN** una persona autorizada selecciona `Caracterización` en una tarjeta de curso
- **THEN** el sistema abre una modal editable con los campos de caracterización y permite guardar o cancelar sin abrir el visor PDF

#### Scenario: Abrir documento

- **WHEN** la persona selecciona `Ver documento`
- **THEN** la modal muestra únicamente el visor PDF y no presenta el detalle estructurado HTML ni controles de edición de caracterización

#### Scenario: Orden de acciones de una tarjeta

- **WHEN** se muestran las acciones de una tarjeta con documento
- **THEN** aparecen en este orden: `Caracterización`, `Elementos`, `Ver documento`


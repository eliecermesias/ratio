# syllabia-implementation Specification

## Purpose

Permite que SyllabIA defina contenidos, experiencia formativa y dominio del curso a partir de un contexto vigente o en borrador autorizado de CurricIA, manteniendo referencias versionadas sin duplicar ni modificar la fuente curricular institucional.

## Requirements

### Requirement: Crear definición desde contexto curricular autorizado

El sistema MUST permitir crear una definición de SyllabIA únicamente a partir de un `curricia-context.v1` autorizado para la IES, programa, curso y versión curricular solicitados. El contexto puede provenir de una malla `CURRENT` o `DRAFT`, priorizando el borrador más reciente.

#### Scenario: Crear definición con fuente autorizada

- **WHEN** una persona con responsabilidad compatible selecciona un curso con contexto curricular vigente o en borrador autorizado
- **THEN** el sistema crea un borrador vinculado a la IES, programa, curso, versión de malla y documento fuente sin exigir período académico

#### Scenario: Intentar crear sin contexto autorizado

- **WHEN** se solicita una definición para un curso sin malla/documento vigente o en borrador autorizado
- **THEN** el sistema rechaza la operación y no crea una definición parcial

### Requirement: Crear documento del curso desde SyllabIA

SyllabIA MUST ser el módulo responsable de crear y administrar el documento consolidado del curso. CurricIA MUST limitarse a exponer la malla y el contexto curricular fuente, sin ofrecer la creación de documentos de curso.

#### Scenario: Crear documento con caracterización

- **WHEN** una persona autorizada crea el documento para un curso existente en CurricIA
- **THEN** el sistema reutiliza facultad, programa, nombre, código, créditos y referencias curriculares, y solicita los demás campos de caracterización definidos para el documento

#### Scenario: Acciones condicionadas por existencia del documento

- **WHEN** el curso todavía no tiene documento de SyllabIA
- **THEN** el sistema muestra la acción de crear y oculta las acciones de agregar elementos y consultar el documento

- **WHEN** el documento ya existe
- **THEN** el sistema muestra las acciones de agregar elementos y consultar el documento consolidado

#### Scenario: Documento independiente del período

- **WHEN** se crea o consulta la definición estable del curso
- **THEN** la operación no exige período académico y conserva esa dimensión para PlaneaIA

### Requirement: Referenciar sin duplicar información curricular

El sistema MUST conservar referencias a competencias, objetivos, resultados de aprendizaje y demás elementos recibidos de CurricIA sin copiarlos como datos editables propios de SyllabIA.

#### Scenario: Consultar elementos de CurricIA

- **WHEN** una persona autorizada consulta una definición
- **THEN** el sistema muestra los elementos curriculares mediante referencias al contexto y a la versión fuente de CurricIA

#### Scenario: Intentar modificar un elemento fuente

- **WHEN** una persona intenta alterar o eliminar desde SyllabIA una competencia, objetivo o resultado de aprendizaje recibido de CurricIA
- **THEN** el sistema rechaza la mutación y conserva la fuente sin cambios

### Requirement: Gestionar contenidos y experiencia formativa propia

El sistema MUST permitir que SyllabIA gestione contenidos, metodologías, actividades, bibliografía y evidencias esperadas propias del curso, manteniendo su trazabilidad hacia las referencias curriculares autorizadas.

#### Scenario: Editar contenido propio

- **WHEN** una persona con permiso edita la estructura temática o la metodología del curso
- **THEN** el sistema guarda el cambio en SyllabIA y conserva intacta la malla y el documento fuente de CurricIA

#### Scenario: Asociar actividad a un resultado fuente

- **WHEN** una persona agrega una actividad o evidencia y selecciona un resultado de aprendizaje autorizado
- **THEN** el sistema guarda la relación mediante el identificador de referencia sin duplicar la descripción del resultado

### Requirement: Gestionar perfiles y criterios de dominio

El sistema MUST permitir definir el perfil de ingreso al curso, el perfil de salida del curso y criterios observables para determinar dominio de conocimientos más allá de una calificación numérica.

#### Scenario: Definir perfil de ingreso y salida

- **WHEN** una persona autorizada completa la definición formativa de un curso
- **THEN** puede registrar conocimientos previos requeridos y capacidades que el estudiante debe demostrar al finalizar

#### Scenario: Definir dominio verificable

- **WHEN** una persona configura un criterio de dominio asociado a un resultado de aprendizaje
- **THEN** el sistema exige una descripción observable y permite vincular evidencias o instrumentos que EvalIA podrá registrar posteriormente

### Requirement: Versionar la definición y detectar fuente desactualizada

El sistema MUST conservar la versión de la definición y las versiones de malla/documento de CurricIA usadas como fuente, permitiendo identificar cambios posteriores.

#### Scenario: CurricIA publica una nueva versión

- **WHEN** la malla o el documento fuente cambia después de crear una definición
- **THEN** la definición conserva su referencia original y queda marcada como potencialmente desactualizada sin sobrescribir su contenido

#### Scenario: Publicar una definición actualizada

- **WHEN** una persona con permiso publica una nueva versión de la definición
- **THEN** el sistema conserva la versión anterior en solo lectura y vincula la nueva versión con la fuente curricular seleccionada

### Requirement: Separar responsabilidades operativas

El sistema MUST impedir que SyllabIA gestione período académico, grupos, docentes, sesiones, horarios, salones o calificaciones.

#### Scenario: Intentar crear una sesión desde SyllabIA

- **WHEN** una persona intenta registrar una sesión, horario o grupo desde la definición del curso
- **THEN** el sistema rechaza la operación y dirige el flujo al módulo responsable, como PlaneaIA

#### Scenario: Registrar dominio del estudiante

- **WHEN** una persona consulta los criterios de dominio definidos por SyllabIA
- **THEN** puede recibirlos como insumo para EvalIA, pero SyllabIA no registra calificaciones ni resultados individuales

### Requirement: Aplicar contexto institucional y mínimo privilegio

El sistema MUST resolver IES activa, responsabilidad vigente, alcance y permiso antes de leer o mutar una definición de SyllabIA.

#### Scenario: Operación dentro del alcance

- **WHEN** una persona solicita una definición de un programa y curso dentro de su alcance vigente
- **THEN** el sistema permite la consulta o edición correspondiente al permiso efectivo

#### Scenario: Recurso de otra IES o fuera de alcance

- **WHEN** una solicitud cambia la IES, programa, curso o definición por un identificador fuera del alcance efectivo
- **THEN** el sistema rechaza la operación sin confirmar la existencia ni devolver datos del recurso protegido

### Requirement: Exponer contratos sin filtrar persistencia

El sistema MUST entregar contratos versionados para la interfaz y consumidores autorizados sin exponer modelos Prisma, secretos, rutas físicas ni documentos históricos no autorizados.

#### Scenario: PlaneaIA consume una definición

- **WHEN** PlaneaIA solicita una definición publicada dentro del contexto autorizado
- **THEN** recibe contenidos, actividades y referencias curriculares necesarias, sin recibir la propiedad de los datos fuente

#### Scenario: EvalIA consume criterios de dominio

- **WHEN** EvalIA solicita los criterios de dominio de un curso autorizado
- **THEN** recibe resultados referenciados, criterios observables y evidencias esperadas para registrar el logro

### Requirement: Auditar operaciones de SyllabIA

El sistema MUST auditar lectura sensible, creación, edición, publicación, rechazo y detección de fuente desactualizada.

#### Scenario: Operación permitida

- **WHEN** una operación de definición se autoriza y ejecuta
- **THEN** la auditoría registra actor, IES, alcance, recurso, acción, resultado, fecha y referencia técnica segura

#### Scenario: Operación rechazada

- **WHEN** una operación se deniega por falta de contexto, vigencia o permiso
- **THEN** el sistema registra el rechazo sin almacenar secretos ni revelar información del recurso protegido en el mensaje al usuario

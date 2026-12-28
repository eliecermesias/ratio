# Spec Delta

## Purpose

Permite que RATIO AI use la agenda publicada de SyllabIA para asistir la planeación de sesiones, recomendar materiales con procedencia verificable y reutilizar un contexto institucional autorizado en distintos módulos.

## ADDED Requirements

### Requirement: Agenda publicada consumible por PlaneaIA

El sistema MUST exponer a PlaneaIA una agenda versionada de SyllabIA con temas, orden o semana, resultados de aprendizaje, actividades y recursos sugeridos, sin permitir mutar la definición fuente.

#### Scenario: Consultar agenda publicada

- **WHEN** un docente con asignación vigente solicita la agenda de un curso y período dentro de la IES activa
- **THEN** el sistema devuelve únicamente la versión publicada autorizada y conserva sus identificadores y versión de SyllabIA

#### Scenario: Agenda no publicada

- **WHEN** una persona solicita usar una definición en borrador, en revisión, archivada u obsoleta para una sesión operativa
- **THEN** el sistema rechaza el uso operativo y explica que debe existir una definición publicada

### Requirement: Selección de temas para una o varias sesiones

El sistema MUST permitir al docente seleccionar uno o varios temas de la agenda publicada para asociarlos a una sesión o a un conjunto de sesiones autorizadas.

#### Scenario: Seleccionar temas

- **WHEN** el docente marca temas de la agenda para una o varias sesiones de sus grupos
- **THEN** el sistema muestra la selección, su relación con resultados y actividades, y la guarda como referencia versionada del plan

#### Scenario: Tema fuera de la agenda

- **WHEN** el docente intenta asociar al plan un tema que no pertenece a la versión publicada seleccionada
- **THEN** el sistema rechaza la referencia y permite registrarlo únicamente como observación o adaptación docente justificable

### Requirement: Propuesta editable de plan de sesión

El sistema MUST permitir que RATIO AI genere una propuesta de plan basada en los temas seleccionados, duración, grupo, resultados, actividades y ambiente disponibles, sin publicarla automáticamente.

#### Scenario: Generar propuesta

- **WHEN** el docente solicita ayuda para una sesión con temas seleccionados y contexto autorizado
- **THEN** RATIO AI devuelve una propuesta editable con objetivo, secuencia, tiempos, metodología, materiales y evaluación formativa

#### Scenario: Duración incompatible

- **WHEN** la propuesta excede la duración real de la sesión o requiere condiciones no disponibles
- **THEN** el sistema señala la incompatibilidad y ofrece una alternativa que el docente debe revisar antes de guardar

### Requirement: Búsqueda trazable de materiales

El sistema MUST permitir buscar materiales relacionados con los temas seleccionados en fuentes institucionales o externas autorizadas, mostrando procedencia y motivo de relevancia.

#### Scenario: Recomendar material

- **WHEN** el docente solicita materiales para una sesión
- **THEN** el sistema presenta resultados con título, tipo, fuente, enlace o identificador, licencia o procedencia disponible y relación con el tema

#### Scenario: Fuente no verificable

- **WHEN** un resultado no tiene procedencia suficiente o no permite identificar sus condiciones de uso
- **THEN** el sistema lo marca como no verificado y no lo presenta como material institucional aprobado

### Requirement: Revisión humana y versionamiento

El sistema MUST guardar las propuestas de IA como borradores editables y exigir revisión del docente antes de compartirlas o asociarlas como plan operativo.

#### Scenario: Aceptar una propuesta revisada

- **WHEN** el docente edita o confirma una propuesta y decide guardarla
- **THEN** el sistema crea una versión del plan con autor, fecha, temas de SyllabIA, cambios manuales y estado de revisión

#### Scenario: Propuesta sin revisión

- **WHEN** una persona intenta publicar o compartir una propuesta que sigue marcada como generada y no revisada
- **THEN** el sistema bloquea la acción y solicita revisión humana

### Requirement: Orquestación transversal y mínimo contexto

El sistema MUST ejecutar las capacidades de IA mediante un orquestador común que use herramientas autorizadas y envíe únicamente el contexto institucional, académico y personal necesario para la tarea.

#### Scenario: Ejecución en contexto activo

- **WHEN** un módulo solicita asistencia con IES, curso, grupo y responsabilidad vigentes
- **THEN** el orquestador resuelve el proveedor autorizado, limita las herramientas al alcance y no mezcla datos de otra IES

#### Scenario: Solicitud fuera de alcance

- **WHEN** una solicitud contiene identificadores de otra IES, un grupo no asignado o una sesión sin autorización
- **THEN** el sistema rechaza la ejecución sin revelar datos del recurso protegido

### Requirement: Auditoría segura de IA

El sistema MUST auditar las ejecuciones y decisiones relevantes de RATIO AI sin almacenar secretos, credenciales ni prompts privados completos.

#### Scenario: Ejecución exitosa

- **WHEN** RATIO AI genera una propuesta o recomendación
- **THEN** la auditoría registra actor, IES, módulo, tipo de tarea, proveedor opaco, versión de contrato, resultado y fecha

#### Scenario: Ejecución denegada

- **WHEN** la autorización, conexión o política de privacidad impide ejecutar la tarea
- **THEN** el sistema registra la denegación y muestra un mensaje seguro sin exponer el contexto protegido

# syllabia-activity-catalog Specification

## Purpose

Permite configurar y reutilizar estrategias de enseñanza y aprendizaje en SyllabIA, conservando la adaptación institucional, la trazabilidad por versión y la relación de cada actividad del syllabus con resultados de aprendizaje y evidencias.

## Requirements

### Requirement: Ofrecer catálogo inicial de estrategias

El sistema MUST ofrecer un catálogo inicial de 28 estrategias de enseñanza y aprendizaje, agrupadas por categoría y con código estable, código corto, nombre, mecánica de aplicación y competencia principal.

#### Scenario: Crear un syllabus nuevo

- **WHEN** una persona autorizada agrega una actividad o una estrategia a un syllabus
- **THEN** puede seleccionar un elemento del catálogo sin escribir nuevamente su clasificación básica

#### Scenario: Consultar el catálogo

- **WHEN** SyllabIA carga el selector de estrategias
- **THEN** muestra los elementos activos de la IES y los elementos base disponibles según el contexto institucional

### Requirement: Presentar estrategias compactas en la agenda

La agenda MUST permitir seleccionar estrategias mediante etiquetas de código corto, mostrar su descripción completa mediante ayuda contextual y renderizar el nombre completo como lista no numerada en el documento y el PDF.

#### Scenario: Seleccionar estrategias

- **WHEN** una persona edita una fila de agenda
- **THEN** puede seleccionar varias estrategias y cada una aparece como una etiqueta compacta sin ampliar innecesariamente la tabla

#### Scenario: Consultar la explicación

- **WHEN** la persona pasa el mouse sobre una etiqueta de estrategia
- **THEN** el sistema muestra su categoría, mecánica de aplicación y competencia principal en una ayuda contextual

#### Scenario: Imprimir la agenda

- **WHEN** se genera el documento o PDF del syllabus
- **THEN** las estrategias se muestran con su nombre completo separadas por viñetas no numeradas y se mantienen las horas presenciales e independientes en columnas distintas

### Requirement: Configurar actividades por institución

El sistema MUST permitir que una IES active, desactive, nombre y describa tipos de actividad propios sin modificar la definición base compartida ni los syllabi históricos.

#### Scenario: Personalizar un tipo

- **WHEN** un administrador curricular autorizado cambia la etiqueta de "Taller" para su IES
- **THEN** el sistema guarda la personalización institucional y mantiene intacto el tipo base y las demás IES

#### Scenario: Desactivar un tipo

- **WHEN** una IES desactiva un tipo de actividad
- **THEN** no aparece para nuevos registros, pero permanece visible en los syllabi históricos que lo utilizaron

### Requirement: Registrar actividad contextual del syllabus

El sistema MUST permitir que una actividad del syllabus conserve tipo, nombre contextual, descripción, modalidad, dedicación, orden, estado y versión del catálogo usado.

#### Scenario: Agregar una actividad

- **WHEN** una persona con permiso edita la experiencia formativa de un curso
- **THEN** el sistema guarda la actividad dentro de la definición versionada de SyllabIA y conserva el tipo seleccionado y su versión

#### Scenario: Actividad sin tipo válido

- **WHEN** una solicitud intenta guardar una actividad con un tipo inexistente, inactivo o de otra IES
- **THEN** el sistema rechaza la operación y no crea una actividad parcial

### Requirement: Asociar actividades con resultados

El sistema MUST permitir asociar cada actividad con uno o varios RA autorizados y, opcionalmente, con evidencias o criterios de dominio definidos para el curso.

#### Scenario: Actividad asociada a un RA

- **WHEN** una persona agrega un taller y selecciona un RA vigente del curso
- **THEN** el sistema guarda la relación mediante identificadores y muestra el RA sin duplicar su texto fuente

#### Scenario: RA fuera del curso

- **WHEN** una persona intenta asociar una actividad con un RA de otro programa, curso o IES
- **THEN** el sistema rechaza la relación y no revela información del RA no autorizado

### Requirement: Versionar actividades publicadas

El sistema MUST conservar la versión de cada catálogo y de cada actividad usada en un syllabus publicado, impidiendo que una personalización posterior cambie su significado histórico.

#### Scenario: Publicar una nueva versión del syllabus

- **WHEN** una persona autorizada publica un syllabus con actividades configuradas
- **THEN** el sistema fija las versiones del catálogo, tipos, relaciones y criterios usados en esa publicación

#### Scenario: Actualizar el catálogo después de publicar

- **WHEN** la IES renombra o reemplaza un tipo de actividad después de una publicación
- **THEN** los syllabi nuevos usan la versión actual y los publicados conservan la etiqueta y versión histórica

### Requirement: Compartir actividades mediante contratos

El sistema MUST permitir que PlaneaIA y EvalIA consulten los tipos y actividades publicados sin adquirir propiedad para modificarlos desde esos módulos.

#### Scenario: PlaneaIA consume una actividad

- **WHEN** PlaneaIA consulta un syllabus publicado dentro del contexto autorizado
- **THEN** recibe el tipo, descripción, modalidad y relaciones con RA necesarios para planear la sesión

#### Scenario: EvalIA consume una evidencia

- **WHEN** EvalIA consulta una actividad vinculada a una evidencia o criterio
- **THEN** recibe la relación curricular autorizada sin modificar el catálogo ni la definición de SyllabIA

### Requirement: Aplicar privacidad y auditoría

El sistema MUST resolver institución, responsabilidad, alcance y permiso antes de administrar o consultar catálogos y actividades, y MUST auditar las mutaciones y lecturas sensibles.

#### Scenario: Usuario de otra IES

- **WHEN** un usuario consulta o modifica un tipo de actividad de otra IES
- **THEN** el sistema rechaza la operación sin revelar el catálogo protegido

#### Scenario: Cambiar un tipo de actividad

- **WHEN** un responsable autorizado crea, edita, activa, desactiva o versiona un tipo
- **THEN** la auditoría registra actor, IES, alcance, recurso, versión, acción, resultado y fecha

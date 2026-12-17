# curricular-reference-catalog Specification

## Purpose

Define un catálogo curricular institucional y programático para objetivos educacionales, objetivos de aprendizaje, competencias, resultados de aprendizaje y marcos externos, conservando origen, alcance, versión y relaciones trazables.

## Requirements

### Requirement: Clasificar referencias curriculares

El sistema MUST distinguir objetivos educacionales del programa (PEO), objetivos de aprendizaje (OA), competencias, resultados de aprendizaje (RA) y criterios de marcos externos como tipos curriculares diferentes.

#### Scenario: Crear un PEO de programa

- **WHEN** una persona con responsabilidad curricular crea un objetivo educacional para un programa
- **THEN** el sistema lo registra como PEO con alcance institucional, de facultad o de programa, sin confundirlo con un OA o RA del curso

#### Scenario: Crear un resultado de aprendizaje

- **WHEN** una persona autorizada crea un RA para un programa o curso
- **THEN** el sistema lo registra como RA con su alcance, estado, versión y relación con el programa institucional correspondiente

### Requirement: Organizar PEO por programa

El sistema MUST asociar cada PEO al programa académico y conservar su código, texto, alcance normalizado y descriptor visible del alcance.

#### Scenario: Mostrar PEO de un programa
- **WHEN** se consulta la configuración de un programa con PEO activos
- **THEN** el sistema muestra un `table-grid` con las columnas `PEO Id`, `PEO Alcance` y `PEO`, respetando el orden del programa analítico

#### Scenario: Programa sin PEO
- **WHEN** se consulta un programa sin PEO activos
- **THEN** la tabla queda disponible para construirlos y el documento del curso omite la sección de objetivos educacionales

### Requirement: Administrar catálogos curriculares separados

El sistema MUST presentar PEO, competencias/CA y RA como catálogos independientes, permitiendo activar o desactivar referencias dentro del programa sin mezclarlas en una configuración plana.

#### Scenario: Gestionar referencias del programa
- **WHEN** un responsable abre la configuración académica de un programa
- **THEN** puede abrir una tabla independiente de PEO, competencias/CA o RA y consultar tipo, código, texto, origen, versión y estado

#### Scenario: Activar una referencia externa
- **WHEN** un responsable activa o desactiva una competencia o RA proveniente de un marco externo
- **THEN** cambia únicamente su aplicabilidad al programa y el texto fuente, código, origen y versión permanecen bloqueados

### Requirement: Registrar origen y propiedad

El sistema MUST registrar si una referencia es institucional, propia del programa, externa o perteneciente a un marco académico, junto con su propietario, fuente, versión y fecha de incorporación.

#### Scenario: Referencia propia de la institución

- **WHEN** una IES crea una competencia u objetivo propio
- **THEN** el sistema lo vincula a la IES y al alcance académico autorizado, registra su creador y permite gobernarlo según el flujo institucional

#### Scenario: Referencia externa

- **WHEN** una persona autorizada incorpora una referencia de un marco externo
- **THEN** el sistema conserva el nombre del marco, versión, identificador externo, texto fuente y evidencia de origen

### Requirement: Proteger marcos externos inmutables

El sistema MUST tratar los elementos importados o declarados como marco externo como solo lectura para usuarios institucionales y módulos consumidores.

#### Scenario: Mostrar un criterio ABET

- **WHEN** un syllabus usa un criterio ABET vigente
- **THEN** el sistema muestra su identificador, texto, marco y versión sin permitir editar ni eliminar el contenido fuente

#### Scenario: Intentar modificar ABET

- **WHEN** un usuario intenta cambiar o eliminar un criterio ABET desde CurricIA o SyllabIA
- **THEN** el sistema rechaza la mutación y conserva la versión externa intacta

### Requirement: Versionar referencias y relaciones

El sistema MUST versionar cambios de referencias, estados y relaciones sin alterar retroactivamente los syllabi publicados que usaron una versión anterior.

#### Scenario: Publicar una nueva versión de un RA

- **WHEN** una persona autorizada publica una nueva versión de un RA
- **THEN** los documentos y syllabi existentes conservan la versión fuente usada y los nuevos contextos pueden resolver la versión publicada

#### Scenario: Retirar una referencia

- **WHEN** una referencia institucional deja de estar vigente
- **THEN** el sistema impide nuevas asociaciones operativas, conserva las asociaciones históricas autorizadas y no borra su trazabilidad

### Requirement: Relacionar marcos y resultados

El sistema MUST permitir mapear PEO, competencias y criterios externos con uno o varios RA compatibles, registrando el tipo de relación y su autoría.

#### Scenario: Relacionar ABET con un RA

- **WHEN** una persona con alcance curricular relaciona un criterio ABET con un RA del programa
- **THEN** el sistema guarda la relación ABET → RA sin copiar ni modificar el texto ABET

#### Scenario: Consultar cobertura curricular

- **WHEN** un consumidor autorizado solicita el mapa de relaciones de un programa
- **THEN** recibe las referencias, sus versiones y las relaciones PEO/competencia/marco → RA dentro de la IES y alcance permitidos

### Requirement: Separar fuente curricular y relación pedagógica

El sistema MUST mantener la autoría de los textos y metadatos de competencias, CA, RA y marcos externos en el catálogo curricular o CurricIA, y MUST permitir que SyllabIA conserve relaciones pedagógicas propias del curso sin modificar esas fuentes.

#### Scenario: SyllabIA muestra y edita la relación del curso

- **WHEN** un usuario abre la modal de alineación curricular de un syllabus
- **THEN** puede consultar competencias, CA, RA y versiones fuente, y puede crear, editar o eliminar relaciones pedagógicas y niveles I/R/A propios del curso si tiene permiso

#### Scenario: Mutación directa del contenido fuente

- **WHEN** una solicitud intenta modificar o eliminar el código, texto, origen o versión de una referencia curricular desde un endpoint de SyllabIA
- **THEN** el servidor rechaza la operación aunque el syllabus esté en estado editable, pero acepta relaciones pedagógicas válidas dentro del alcance del curso

### Requirement: Aislar referencias por institución y alcance

El sistema MUST filtrar las referencias, versiones y relaciones por IES activa, programa, curso, responsabilidad, alcance y permiso efectivo.

#### Scenario: Solicitud de otra IES

- **WHEN** un usuario solicita una referencia o relación perteneciente a otra IES
- **THEN** el sistema rechaza la solicitud sin revelar el contenido ni confirmar la existencia del recurso protegido

#### Scenario: Director fuera de su programa

- **WHEN** un director consulta o modifica referencias de un programa no asignado
- **THEN** el sistema rechaza la operación y conserva las referencias sin cambios

### Requirement: Exponer referencias mediante contrato autorizado

El sistema MUST entregar referencias curriculares mediante un contrato versionado que incluya tipo, origen, versión, estado, texto autorizado y relaciones aplicables sin exponer persistencia interna.

#### Scenario: SyllabIA consume referencias

- **WHEN** SyllabIA solicita referencias para un curso autorizado
- **THEN** recibe los PEO, OA, competencias, RA y criterios externos aplicables con sus identificadores y relaciones de cobertura

#### Scenario: Fuente desactualizada

- **WHEN** el contexto fuente de un syllabus ya no coincide con la versión vigente
- **THEN** el contrato marca la referencia como desactualizada sin sobrescribir la versión histórica usada por el syllabus

### Requirement: Auditar el gobierno curricular

El sistema MUST auditar creación, importación, modificación, publicación, relación, desactivación, consulta sensible y rechazo de referencias curriculares.

#### Scenario: Crear una relación curricular

- **WHEN** un responsable crea una relación entre un criterio externo y un RA
- **THEN** la auditoría registra actor, IES, alcance, referencias, versiones, acción, resultado y fecha

#### Scenario: Rechazar una edición externa

- **WHEN** un usuario intenta modificar un elemento inmutable
- **THEN** el sistema registra el rechazo sin incluir secretos ni contenido innecesario en el mensaje o la auditoría técnica

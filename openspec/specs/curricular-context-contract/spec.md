# curricular-context-contract Specification

## Purpose

Define un contrato de lectura seguro para que SyllabIA y otros módulos consuman únicamente la malla y el documento curricular vigente autorizados para la IES y el programa activos.

## Requirements

### Requirement: Contexto curricular autorizado

El sistema MUST entregar contexto curricular filtrado por IES, programa, responsabilidad vigente, alcance, permiso efectivo, malla vigente, curso y documento curricular vigente, incluyendo las referencias curriculares y actividades publicadas aplicables.

#### Scenario: SyllabIA solicita contexto

- **WHEN** SyllabIA solicita el contexto de un curso para definir el syllabus y el usuario tiene una asignación docente vigente o una responsabilidad curricular compatible
- **THEN** recibe malla, período curricular, curso, créditos, prerrequisitos, documento vigente, PEO/OA/competencias/RA autorizados, relaciones de marcos externos y actividades publicadas permitidas para el usuario y el alcance

#### Scenario: Solicitud fuera del alcance

- **WHEN** un consumidor solicita datos de otra IES, programa, curso, referencia, actividad o recurso no autorizado por el contexto efectivo
- **THEN** el sistema rechaza la solicitud y no revela información del alcance ajeno

#### Scenario: Acceso por API o servicio de IA

- **WHEN** un API o servicio de IA solicita el contexto sin pasar por la interfaz
- **THEN** aplica el mismo contrato de IES, responsabilidad, alcance y permiso y solo devuelve los recursos autorizados, con sus versiones y relaciones

#### Scenario: Criterio ABET en el contexto

- **WHEN** un criterio ABET está relacionado con un RA vigente del programa y aplica al curso solicitado
- **THEN** el contrato entrega el criterio, su identificador, versión y relación con el RA como referencia inmutable y de solo lectura

### Requirement: Contexto histórico separado

El sistema MUST excluir documentos obsoletos y archivados del contexto operativo, manteniéndolos disponibles únicamente para trazabilidad autorizada.

#### Scenario: Documento archivado

- **WHEN** SyllabIA solicita contexto operativo después de que un documento fue archivado
- **THEN** el sistema no lo entrega como fuente vigente y conserva su referencia histórica separada

### Requirement: Separación de responsabilidades

El sistema MUST dejar fuera de CurricIA la administración de instituciones, facultades, programas maestros, cursos maestros, períodos académicos, calendarios, horarios y salones, y MUST impedir que una responsabilidad docente los administre por defecto.

#### Scenario: Intentar editar catálogo maestro

- **WHEN** una persona intenta modificar una facultad, programa, curso maestro o calendario desde CurricIA
- **THEN** el sistema rechaza la operación y dirige al módulo de Configuración correspondiente

#### Scenario: Gestión operativa externa

- **WHEN** una persona necesita gestionar horarios o salones
- **THEN** CurricIA no crea esos datos y el flujo se dirige al módulo responsable, como GeneraIA

#### Scenario: Docente intenta administrar la fuente

- **WHEN** un docente con una asignación de curso intenta cambiar la estructura curricular fuente
- **THEN** el sistema rechaza la operación salvo que exista una responsabilidad curricular explícita con alcance compatible

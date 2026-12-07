# curricular-context-contract Specification

## Purpose

Define un contrato de lectura seguro para que SyllabIA y otros módulos consuman únicamente la malla y el documento curricular vigente autorizados para la IES y el programa activos.

## Requirements

### Requirement: Contexto curricular autorizado
El sistema MUST entregar el contexto curricular filtrado por IES, programa, malla vigente, curso y documento curricular vigente.

#### Scenario: SyllabIA solicita contexto
- **WHEN** SyllabIA solicita el contexto de un curso para planear sesiones
- **THEN** recibe malla, período curricular, curso, créditos, prerrequisitos, RA, contenidos y documento vigente permitidos para el usuario y programa

#### Scenario: Solicitud fuera del alcance
- **WHEN** un consumidor solicita datos de otra IES, programa o curso no autorizado
- **THEN** el sistema rechaza la solicitud y no revela información del alcance ajeno

### Requirement: Contexto histórico separado
El sistema MUST excluir documentos obsoletos y archivados del contexto operativo, manteniéndolos disponibles únicamente para trazabilidad autorizada.

#### Scenario: Documento archivado
- **WHEN** SyllabIA solicita contexto operativo después de que un documento fue archivado
- **THEN** el sistema no lo entrega como fuente vigente y conserva su referencia histórica separada

### Requirement: Separación de responsabilidades
El sistema MUST dejar fuera de CurricIA la administración de instituciones, facultades, programas maestros, cursos maestros, períodos académicos, calendarios, horarios y salones.

#### Scenario: Intentar editar catálogo maestro
- **WHEN** una persona intenta modificar una facultad, programa, curso maestro o calendario desde CurricIA
- **THEN** el sistema rechaza la operación y dirige al módulo de Configuración correspondiente

#### Scenario: Gestión operativa externa
- **WHEN** una persona necesita gestionar horarios o salones
- **THEN** CurricIA no crea esos datos y el flujo se dirige al módulo responsable, como GeneraIA

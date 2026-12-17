# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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

# Spec Delta

## Purpose

Permite transformar el marco curricular y la malla de un programa en un diseño microcurricular trazable por curso, unidad o módulo, con actividades, evaluación, horas y controles de consistencia.

## ADDED Requirements

### Requirement: Asociación curricular del curso
El sistema MUST relacionar cada curso con su período, créditos, competencias y RA trabajados dentro de la malla del programa.

#### Scenario: Asociar curso a competencias y RA
- **WHEN** una persona documenta un curso de la malla
- **THEN** puede seleccionar las competencias y RA que desarrolla y el sistema conserva la asociación con el semestre y los créditos del curso

### Requirement: Estructura por unidades
El sistema MUST permitir organizar el documento de curso en unidades, módulos o problemas de aprendizaje con nombre, enfoque didáctico, saberes, RA y horas.

#### Scenario: Crear una unidad
- **WHEN** una persona agrega una unidad al documento
- **THEN** puede registrar su nombre, saberes asociados, RA, enfoque didáctico, horas y estado de avance

### Requirement: Objetivos, temas y materiales
El sistema MUST permitir relacionar objetivos específicos, temas y materiales con una unidad y con los saberes o RA correspondientes.

#### Scenario: Documentar contenidos de una unidad
- **WHEN** una persona registra un tema o material
- **THEN** puede identificar el saber y la unidad a la que pertenece y el sistema valida que los códigos referenciados existan

### Requirement: Actividades por momento
El sistema MUST permitir registrar actividades previas, durante la clase y posteriores, indicando participantes, recursos relacionados y estado.

#### Scenario: Registrar actividad durante la clase
- **WHEN** una persona documenta una actividad de aula
- **THEN** puede indicar si la realiza el docente, el estudiante o ambos, relacionarla con saberes/temas/materiales y marcar su estado

### Requirement: Evaluación de la unidad
El sistema MUST permitir registrar evaluaciones formativas, sumativas u otros mecanismos con descripción, criterios, RA, actividades y saberes asociados.

#### Scenario: Registrar evaluación trazable
- **WHEN** una persona agrega una evaluación a una unidad
- **THEN** puede relacionar el mecanismo con criterios de valoración, RA, actividades y saberes sin perder la trazabilidad

### Requirement: Validación microcurricular
El sistema MUST mostrar alertas de códigos inválidos, relaciones duplicadas, RA sin competencia, saberes incompletos, unidades sin horas y referencias inconsistentes.

#### Scenario: Cerrar un diseño con alertas
- **WHEN** una persona intenta marcar el diseño microcurricular como listo para revisión
- **THEN** el sistema muestra las alertas abiertas y solo permite declarar el diseño listo cuando las reglas configuradas estén resueltas o justificadas

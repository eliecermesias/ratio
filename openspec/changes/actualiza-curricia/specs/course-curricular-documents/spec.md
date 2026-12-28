# Spec Delta

## ADDED Requirements

### Requirement: Saberes del curso
El sistema MUST permitir documentar saberes de Hacer, Conocer y Ser en el documento del curso cuando el programa active esas dimensiones.

#### Scenario: Curso con saberes seleccionados
- **WHEN** una persona edita el documento de un curso con saberes habilitados
- **THEN** puede registrar los saberes aplicables y relacionarlos con RA, actividades o evidencias

### Requirement: Dimensiones de saber opcionales
El sistema MUST permitir que cada programa determine qué dimensiones de saber utiliza sin obligar a diligenciar las no aplicables.

#### Scenario: Programa que no usa Ser
- **WHEN** el programa no tiene habilitada la dimensión Ser
- **THEN** los documentos del programa no muestran campos obligatorios de Ser ni bloquean su publicación

### Requirement: Evaluación por competencias del curso
El sistema MUST permitir configurar si el documento aplica evaluación por competencias y, cuando aplique, relacionar competencias/RA con criterios, evidencias, instrumentos y resultados.

#### Scenario: Curso evaluado por competencias
- **WHEN** el documento pertenece a un programa que aplica evaluación por competencias
- **THEN** la persona autorizada puede registrar la matriz de evaluación y su trazabilidad hacia RA

#### Scenario: Curso sin evaluación por competencias
- **WHEN** la política del programa indica que la evaluación por competencias no aplica
- **THEN** el documento puede publicarse sin exigir una matriz de competencias, sin perder sus evaluaciones ordinarias

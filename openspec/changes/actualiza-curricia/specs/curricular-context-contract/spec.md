# Spec Delta

## ADDED Requirements

### Requirement: Contexto del marco curricular
El sistema MUST entregar a SyllabIA el perfil de egreso, competencias, objetivos, RA y políticas de saberes/evaluación vigentes autorizados para el programa.

#### Scenario: SyllabIA solicita contexto completo
- **WHEN** SyllabIA solicita el contexto curricular de un curso autorizado
- **THEN** recibe el marco curricular vigente junto con la malla, prerrequisitos, documento y referencias aplicables

### Requirement: Respetar dimensiones no aplicables
El sistema MUST marcar como no aplicables las dimensiones de saber y evaluación por competencias desactivadas por el programa.

#### Scenario: Consumir un programa sin evaluación por competencias
- **WHEN** SyllabIA recibe contexto de un programa que no aplica evaluación por competencias
- **THEN** no recibe una matriz obligatoria de competencias y conserva la política como metadato del programa

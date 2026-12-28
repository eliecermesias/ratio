# Spec Delta

## Purpose

Define el marco curricular de un programa académico y la trazabilidad que conecta el perfil de egreso con competencias, objetivos, resultados de aprendizaje, saberes y evaluación.

## ADDED Requirements

### Requirement: Perfil de egreso del programa
El sistema MUST permitir registrar y versionar el perfil de egreso de cada programa académico.

#### Scenario: Crear perfil de egreso
- **WHEN** una persona con responsabilidad curricular registra el perfil de un programa
- **THEN** el sistema guarda su texto, versión, estado, responsable y relación con el programa de la misma IES

### Requirement: Jerarquía del marco curricular
El sistema MUST representar la relación perfil de egreso → competencias → objetivos específicos/OA → RA.

#### Scenario: Consultar la derivación curricular
- **WHEN** una persona abre el marco curricular de un programa
- **THEN** puede recorrer cada relación y conocer qué competencias, objetivos y RA contribuyen al perfil de egreso

### Requirement: Saberes opcionales
El sistema MUST permitir configurar y documentar saberes de Hacer, Conocer y Ser como dimensiones opcionales orientadas al desarrollo de la persona.

#### Scenario: Programa sin dimensión Ser
- **WHEN** una IES no utiliza la dimensión Ser en un programa
- **THEN** puede desactivarla sin crear campos obligatorios vacíos ni afectar las demás dimensiones

### Requirement: Política de evaluación por competencias
El sistema MUST permitir indicar si un programa aplica evaluación por competencias y conservar sus criterios de activación, evidencias e instrumentos cuando esté habilitada.

#### Scenario: Evaluación no aplicada
- **WHEN** un programa marca que no aplica evaluación por competencias
- **THEN** CurricIA conserva la decisión y no exige matrices, instrumentos o resultados de evaluación por competencia

### Requirement: Versionamiento del marco
El sistema MUST conservar versiones publicadas del perfil y sus relaciones sin modificar retroactivamente mallas o documentos que usaron una versión anterior.

#### Scenario: Publicar una nueva versión
- **WHEN** una persona autorizada publica una nueva versión del marco curricular
- **THEN** los documentos vigentes conservan la versión fuente utilizada y los nuevos documentos pueden seleccionar la versión publicada

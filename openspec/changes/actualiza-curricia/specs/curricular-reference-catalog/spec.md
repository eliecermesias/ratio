# Spec Delta

## ADDED Requirements

### Requirement: Objetivos específicos vinculados
El sistema MUST permitir diferenciar objetivos específicos y OA, y relacionarlos con competencias del programa.

#### Scenario: Crear objetivo específico
- **WHEN** una persona autorizada registra un objetivo específico para una competencia
- **THEN** el sistema conserva su código, texto, versión, estado y relación con la competencia sin confundirlo con un RA

### Requirement: Derivación de resultados de aprendizaje
El sistema MUST permitir relacionar cada RA con una o más competencias y objetivos del programa, conservando la versión de cada referencia.

#### Scenario: Consultar RA derivados
- **WHEN** una persona consulta los RA de un programa
- **THEN** puede identificar las competencias y objetivos que originan cada RA y los cursos o documentos que lo desarrollan

### Requirement: Marco de egreso en el catálogo
El sistema MUST permitir asociar el perfil de egreso y sus versiones con las competencias, objetivos y RA activos del programa.

#### Scenario: Cambiar una referencia del marco
- **WHEN** una versión del perfil o de una competencia deja de estar vigente
- **THEN** el sistema conserva las relaciones históricas y bloquea nuevas asociaciones operativas con esa versión

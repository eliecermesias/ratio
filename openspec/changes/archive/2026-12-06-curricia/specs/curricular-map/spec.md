# Spec Delta

## Purpose

Permite construir y mantener la malla curricular específica de cada programa académico, organizando cursos por períodos curriculares y haciendo visibles sus créditos, relaciones y avance de autoría.

## ADDED Requirements

### Requirement: Malla curricular por programa
El sistema MUST permitir construir una malla curricular propia para cada programa asociado, usando cursos del catálogo de Configuración sin duplicar ni modificar sus datos maestros.

#### Scenario: Iniciar una malla vacía
- **WHEN** una persona autorizada abre la malla de un programa sin cursos
- **THEN** el sistema muestra la grilla completa de períodos definida en Configuración, sin cursos, y permite agregar un curso desde cualquier columna

#### Scenario: Aislamiento de la malla
- **WHEN** una persona solicita la malla de un programa de otra IES o no asociado
- **THEN** el sistema rechaza la operación sin revelar cursos, relaciones ni documentos del alcance ajeno

### Requirement: Períodos curriculares configurables
El sistema MUST organizar la malla por períodos curriculares ordenados cuya cantidad, etiqueta (semestre, período, trimestre, módulo o año) y duración provienen de la asociación del programa en Configuración. CurricIA MUST renderizar la grilla configurada y MUST NOT crear o eliminar períodos estructurales desde la malla.

#### Scenario: Cargar una malla con cantidad configurada
- **WHEN** una persona abre un programa configurado con 10 períodos
- **THEN** el sistema muestra las columnas 1 a 10, aunque todavía no existan cursos en ninguna de ellas

#### Scenario: Conservar períodos vacíos
- **WHEN** una persona consulta una malla con períodos sin cursos entre dos períodos ocupados
- **THEN** el sistema muestra esos períodos vacíos y no los elimina ni compacta automáticamente

### Requirement: Agregar curso a la malla
El sistema MUST solicitar período curricular, créditos, tipo de curso, posición y prerrequisitos al incorporar un curso del catálogo a una malla.

#### Scenario: Agregar curso desde una columna
- **WHEN** una persona hace doble clic en una columna y completa nombre, código, sigla opcional y créditos válidos
- **THEN** el sistema crea el curso o su ubicación en la malla con el período de la columna ya seleccionado y conserva el catálogo maestro sin modificarlo

#### Scenario: Curso compartido entre programas
- **WHEN** el mismo curso se agrega a dos programas
- **THEN** cada malla conserva su propio período, créditos, posición, tipo y relaciones de prerrequisito

### Requirement: Editor visual de la malla
El sistema MUST ofrecer un canvas visual con columnas fijas definidas por Configuración, nodos de cursos, creación contextual por doble clic y conectores direccionales de prerrequisitos.

#### Scenario: Mover un curso
- **WHEN** una persona arrastra un nodo de curso desde un período a otro
- **THEN** el sistema actualiza su período y posición dentro del borrador de la malla, mostrando confirmación del cambio

#### Scenario: Crear curso desde una columna
- **WHEN** una persona hace doble clic en una columna de período curricular
- **THEN** el sistema abre una modal contextual para registrar nombre, código, sigla opcional y créditos, y al guardar agrega el nodo al período seleccionado

#### Scenario: Dibujar un prerrequisito
- **WHEN** una persona conecta el nodo de un curso prerrequisito con el nodo del curso dependiente
- **THEN** el sistema crea una flecha direccional y conserva la relación en la malla

#### Scenario: Usar controles del canvas
- **WHEN** una persona consulta una malla extensa
- **THEN** puede hacer zoom, paneo, ajustar la vista y usar un minimapa sin perder la referencia de las columnas curriculares

#### Scenario: Evitar ciclos
- **WHEN** una persona intenta crear un prerrequisito que produciría un ciclo
- **THEN** el sistema rechaza la conexión y explica que la malla quedaría circular

### Requirement: Alternativas accesibles al canvas
El sistema MUST ofrecer controles de teclado y formularios equivalentes a arrastrar nodos y dibujar conectores.

#### Scenario: Mover sin arrastre
- **WHEN** una persona selecciona "Mover al período" desde el menú de un curso
- **THEN** puede escoger el período destino y el sistema actualiza la malla sin requerir arrastre

#### Scenario: Crear prerrequisito sin dibujar
- **WHEN** una persona selecciona "Agregar prerrequisito" desde el detalle de un curso
- **THEN** puede escoger otro curso elegible y el sistema crea la relación con foco visible y mensaje de resultado

#### Scenario: Crear curso con doble clic
- **WHEN** una persona hace doble clic en una columna y se abre la modal de creación
- **THEN** la modal tiene título descriptivo, labels visibles, foco en el primer campo, cierre explícito, resumen de errores enfocable y devuelve el foco al tablero al cerrar

#### Scenario: Usar el tablero con movimiento reducido
- **WHEN** una persona tiene activado `prefers-reduced-motion`
- **THEN** el tablero mantiene las operaciones de creación, movimiento y conexión sin animaciones no esenciales ni pérdida de contexto

### Requirement: Versionamiento de la malla
El sistema MUST guardar la malla como borrador versionable y conservar los períodos, posiciones, créditos y prerrequisitos usados por cada versión aprobada.

#### Scenario: Publicar una malla
- **WHEN** una persona autorizada aprueba una versión completa de la malla
- **THEN** el sistema la marca como vigente y conserva la versión anterior como historial de solo lectura

### Requirement: Densidad visual de las tarjetas
El sistema MUST mantener las tarjetas de curso alineadas al inicio de cada período y usar únicamente la altura de su contenido, conservando espacio libre para nuevos cursos.

#### Scenario: Malla con pocos cursos
- **WHEN** un período tiene uno o pocos cursos
- **THEN** las tarjetas no se estiran para llenar toda la columna y las acciones iconográficas permanecen junto al contenido del curso

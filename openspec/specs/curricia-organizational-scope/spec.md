# curricia-organizational-scope Specification

## Purpose

Define el alcance organizacional que conecta las responsabilidades de Seguridad con las facultades, programas y mallas visibles en CurricIA, conservando el aislamiento entre instituciones.

## Requirements

### Requirement: Alcance curricular por responsabilidad

El sistema MUST filtrar los programas visibles y autorizables según el alcance activo de la responsabilidad o perfil: institución para rector y vicerrector académico, facultad para decano y programa para director de programa.

#### Scenario: Director consulta CurricIA

- **WHEN** un director con una asignación vigente de alcance `PROGRAM` abre CurricIA
- **THEN** solo puede seleccionar y consultar la malla del programa asignado dentro de su IES

#### Scenario: Decano consulta CurricIA

- **WHEN** un decano con una asignación vigente de alcance `FACULTY` abre CurricIA
- **THEN** puede seleccionar los programas asociados a su facultad y no los programas de otra facultad

#### Scenario: Rector o vicerrector consulta CurricIA

- **WHEN** un rector o vicerrector académico tiene una asignación institucional vigente
- **THEN** puede consultar los programas activos de su IES sin ampliar el acceso a otra institución

### Requirement: Alcance de edición consistente

El servidor MUST validar el mismo alcance organizacional al crear, editar, mover, documentar o publicar elementos de una malla, aunque el identificador del programa provenga de una petición manipulada.

#### Scenario: Director edita su programa

- **WHEN** el director envía una operación curricular para su programa asignado y conserva una responsabilidad de edición vigente
- **THEN** la operación se ejecuta y queda auditada con la institución y el alcance autorizado

#### Scenario: Intento fuera del alcance

- **WHEN** un usuario envía una operación para un programa de otra facultad, otro programa o otra IES
- **THEN** el servidor rechaza la operación sin revelar ni modificar la malla ajena

### Requirement: Catálogo de facultades institucional

El sistema MUST conservar las facultades dentro de su IES y permitir que un programa activo tenga una facultad asociada para resolver el alcance del decano.

#### Scenario: Asignar una facultad

- **WHEN** una asignación de perfil usa alcance `FACULTY`
- **THEN** el alcance solo es válido si la facultad existe, está activa y pertenece a la IES del usuario

#### Scenario: Programa sin facultad

- **WHEN** un programa no tiene facultad asociada
- **THEN** no se incluye por una asignación de decano hasta que se complete su clasificación, pero puede seguir siendo visible por una asignación directa de programa o institucional autorizada

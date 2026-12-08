# Spec Delta

## Purpose

Permite administrar responsabilidades institucionales explícitas, temporales y delimitadas por alcance para que las capacidades académicas se asignen de forma verificable y no se deriven de asociaciones personales.

## ADDED Requirements

### Requirement: Catálogo de responsabilidades institucionales
El sistema MUST ofrecer responsabilidades institucionales diferenciadas de roles técnicos, incluyendo como mínimo docente, coordinador curricular, director de programa, decano, vicerrector académico, rector y administrador curricular.

#### Scenario: Consultar responsabilidades
- **WHEN** un administrador autorizado configura una asignación
- **THEN** el sistema muestra únicamente responsabilidades válidas y sus capacidades descriptivas sin convertir el nombre en permiso global

### Requirement: Asignación con institución y alcance
El sistema MUST registrar cada responsabilidad con usuario, institución, responsabilidad, tipo y referencia de alcance, vigencia, estado y actor que la asignó.

#### Scenario: Asignar director a un programa
- **WHEN** una persona autorizada asigna la responsabilidad de director a un usuario para un programa institucional
- **THEN** el sistema guarda la IES, programa, fecha de inicio, estado y asignador, y limita la responsabilidad a ese programa

#### Scenario: Asignar docente a alcance institucional
- **WHEN** una institución asigna una responsabilidad con alcance institucional
- **THEN** el sistema conserva el alcance explícito y solo habilita las capacidades definidas por la política de esa responsabilidad

### Requirement: Vigencia y estados de asignación
El sistema MUST permitir vigencia temporal y estados de asignación, y MUST considerar activa solo una asignación vigente, no revocada y compatible con la fecha de la operación.

#### Scenario: Asignación vencida
- **WHEN** la fecha actual supera `ends_at` de una asignación
- **THEN** el sistema la excluye de los permisos efectivos aunque la membresía institucional continúe activa

#### Scenario: Revocar responsabilidad
- **WHEN** un administrador autorizado revoca una asignación activa
- **THEN** el sistema impide nuevas operaciones basadas en ella y conserva el historial de la revocación

### Requirement: Delegación limitada y no elevación implícita
El sistema MUST impedir que una responsabilidad permita asignar o aprobar fuera de su propio alcance y MUST exigir un permiso de delegación explícito para gestionar responsabilidades de terceros.

#### Scenario: Director asigna fuera de su programa
- **WHEN** un director intenta asignar una responsabilidad para otro programa o IES
- **THEN** el sistema rechaza la operación y no crea ni modifica la asignación

#### Scenario: Administrador curricular sin aprobación
- **WHEN** un administrador curricular con permiso de soporte intenta aprobar una malla
- **THEN** el sistema permite solo las operaciones de soporte autorizadas y rechaza la aprobación si no existe permiso específico

### Requirement: Auditoría de asignaciones
El sistema MUST auditar creación, edición, delegación, revocación y consulta sensible de asignaciones con actor, institución, alcance, valores afectados, resultado y fecha.

#### Scenario: Crear asignación auditada
- **WHEN** se crea una asignación válida
- **THEN** el sistema registra quién la creó, para qué IES y alcance, su vigencia y el resultado

#### Scenario: Intento no autorizado
- **WHEN** un usuario sin permiso intenta modificar una asignación
- **THEN** el sistema rechaza y audita el intento sin exponer datos privados de la asignación

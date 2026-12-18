# Spec Delta

## Purpose

Permite registrar la disponibilidad docente y asignar horarios recurrentes de cursos y grupos durante un período académico, respetando restricciones de personas, ambientes y recursos con decisiones humanas auditables.

## ADDED Requirements

### Requirement: Registrar disponibilidad docente por período

El sistema MUST permitir al docente registrar y editar su disponibilidad horaria para una IES y período académico dentro de su contexto activo.

#### Scenario: Registrar una franja disponible

- **WHEN** el docente selecciona un período, día de la semana y franja de inicio y fin válidos
- **THEN** el sistema guarda la disponibilidad vinculada al docente, IES, período y zona horaria institucional

#### Scenario: Disponibilidad fuera del contexto

- **WHEN** el docente intenta registrar disponibilidad para otra IES, período no autorizado o una franja inválida
- **THEN** el sistema rechaza la operación y no crea una relación parcial

### Requirement: Gestionar disponibilidad recurrente y excepciones

El sistema MUST permitir repetir una disponibilidad durante un intervalo del período y registrar excepciones por fecha, festivo, ausencia o bloqueo temporal.

#### Scenario: Repetir disponibilidad semanal

- **WHEN** el docente define una franja semanal con fecha inicial y final
- **THEN** el sistema muestra las ocurrencias generadas y las usa como restricciones para asignar horarios

#### Scenario: Excluir una fecha

- **WHEN** el docente marca una fecha concreta como no disponible dentro de una regla recurrente
- **THEN** el sistema conserva la regla y excluye únicamente la ocurrencia indicada

### Requirement: Consultar franjas candidatas para asignación

El sistema MUST permitir al director consultar franjas candidatas para un curso o grupo, considerando disponibilidad docente, período, duración, modalidad y ambientes compatibles.

#### Scenario: Encontrar franja compatible

- **WHEN** el director solicita opciones para un grupo con docente asignado y duración definida
- **THEN** el sistema muestra solo franjas compatibles con la disponibilidad vigente y señala las restricciones aplicadas

#### Scenario: No hay coincidencias

- **WHEN** ninguna franja satisface la disponibilidad del docente o las condiciones del ambiente
- **THEN** el sistema muestra un estado vacío explicativo y permite revisar restricciones o solicitar una excepción

### Requirement: Asignar y publicar horarios recurrentes

El sistema MUST permitir al director asignar a un grupo un horario recurrente con fechas de vigencia, docente, ambiente y modalidad, y publicarlo mediante una acción explícita.

#### Scenario: Asignar horario compatible

- **WHEN** el director selecciona una franja candidata válida para un grupo dentro de su alcance
- **THEN** el sistema crea el horario en estado de borrador, materializa sus ocurrencias y permite publicarlo

#### Scenario: Publicar horario

- **WHEN** el director confirma la publicación de un horario sin conflictos bloqueantes
- **THEN** el sistema cambia el estado a publicado, notifica a las personas autorizadas y conserva la versión asignada

### Requirement: Bloquear conflictos y controlar excepciones

El sistema MUST impedir por defecto solapamientos de docente, grupo, ambiente o recurso reservado, y MUST exigir motivo y autorización para una excepción.

#### Scenario: Conflicto de docente

- **WHEN** un director intenta asignar al docente en dos grupos incompatibles en la misma franja
- **THEN** el sistema bloquea la publicación y muestra el conflicto con una alternativa o acción de corrección

#### Scenario: Excepción fuera de disponibilidad

- **WHEN** una persona autorizada solicita publicar un horario fuera de la disponibilidad docente
- **THEN** el sistema exige motivo, responsable autorizador y evidencia, y registra la excepción antes de permitir la decisión configurada

### Requirement: Separar consulta por perfil

El sistema MUST permitir al docente gestionar su disponibilidad, al director asignar y publicar horarios de sus programas, y a decano y vicerrectoría consultar sin editar la programación ordinaria.

#### Scenario: Docente consulta horario asignado

- **WHEN** el docente abre su calendario en la IES activa
- **THEN** puede consultar sus horarios, sesiones y excepciones autorizadas, pero no alterar una asignación publicada desde el calendario

#### Scenario: Decano o vicerrector consulta

- **WHEN** un decano o vicerrector abre la programación dentro de su ámbito
- **THEN** puede consultar ocupación, conflictos, disponibilidad y horarios publicados sin controles de mutación ordinaria

### Requirement: Auditar disponibilidad y programación

El sistema MUST auditar disponibilidad, excepciones, creación, edición, publicación, cancelación y consulta sensible de horarios con actor, IES, alcance, período y motivo.

#### Scenario: Cambiar disponibilidad

- **WHEN** el docente agrega, modifica o elimina una franja o excepción
- **THEN** la auditoría registra el cambio y conserva el historial necesario para explicar decisiones de programación

#### Scenario: Cambiar contexto o vigencia

- **WHEN** cambia la IES activa o vence la asignación docente
- **THEN** el sistema invalida acciones nuevas fuera del contexto y conserva los horarios históricos según autorización

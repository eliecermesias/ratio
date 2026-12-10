# teaching-assignments Specification

## Purpose

Representa asignaciones docentes concretas para que PlaneaIA y los módulos de enseñanza sepan qué persona puede operar sobre un curso, grupo y período, manteniendo separada la autoría curricular.

## Requirements

### Requirement: Asignación docente contextual
El sistema MUST permitir asignar una persona a una IES, programa, curso, grupo y período académico, con inicio, fin y estado de asignación.

#### Scenario: Asignar docente a un grupo
- **WHEN** un responsable con alcance sobre el programa asigna un docente a un curso y grupo de un período
- **THEN** el sistema guarda la asignación vinculada a la IES y permite resolverla como contexto docente vigente

#### Scenario: Inconsistencia institucional
- **WHEN** una solicitud combina un curso, programa o grupo perteneciente a otra IES
- **THEN** el sistema rechaza la asignación y conserva intactas las relaciones válidas

### Requirement: Consulta docente derivada de asignación
El sistema MUST limitar la consulta operativa derivada de docencia a cursos y períodos cubiertos por una asignación vigente. Cuando exista el perfil DOCENTE explícito con `curricular.read` en la IES activa, CurricIA MUST permitir consulta de las mallas activas de esa IES en modo lectura, sin convertirla en autoría curricular.

#### Scenario: Docente consulta curso asignado
- **WHEN** un docente solicita el contexto vigente de un curso dentro de su asignación activa
- **THEN** recibe únicamente la información curricular autorizada para ese curso, grupo y período

#### Scenario: Docente consulta curso no asignado
- **WHEN** un docente solicita un curso de su IES que no está cubierto por una asignación vigente
- **THEN** el sistema rechaza la consulta o entrega solo la información pública definida por la política, sin exponer documentos privados

#### Scenario: Perfil DOCENTE consulta una malla institucional
- **WHEN** una persona tiene DOCENTE vigente en la IES activa y selecciona una malla activa de esa IES
- **THEN** CurricIA muestra la malla y su distribución curricular en modo consulta, sin habilitar crear, editar, revisar o publicar

#### Scenario: Cargo académico con función docente transversal
- **WHEN** una persona tiene DECANO o VICERRECTOR en la IES activa y además DOCENTE vigente, y selecciona una malla de otra facultad
- **THEN** CurricIA permite consultar las facultades y programas activos de la IES en modo lectura, mientras conserva la edición únicamente para los alcances administrativos que correspondan

#### Scenario: DOCENTE vigente en otra IES
- **WHEN** una persona cambia a una IES donde tiene DOCENTE vigente y no tiene un perfil administrativo allí
- **THEN** recibe el acceso de consulta definido para DOCENTE en esa IES sin importar sus perfiles administrativos en otras IES

### Requirement: Separación entre docencia y gobierno curricular
El sistema MUST impedir que una asignación docente conceda por sí sola crear, editar, revisar, aprobar o publicar una malla o documento curricular.

#### Scenario: Docente intenta editar malla
- **WHEN** un docente asignado a un curso intenta modificar la malla
- **THEN** el sistema rechaza la mutación salvo que exista además una responsabilidad curricular explícita con alcance compatible

#### Scenario: Responsable con doble función
- **WHEN** una persona tiene asignación docente y responsabilidad de director para el mismo programa
- **THEN** el sistema evalúa cada acción según la responsabilidad y permiso aplicables, sin elevar todas las acciones por la asignación docente

### Requirement: Vigencia y cambios de asignación
El sistema MUST excluir asignaciones vencidas, canceladas o suspendidas de los contextos docentes nuevos y conservar su historial para trazabilidad.

#### Scenario: Finalizar período
- **WHEN** finaliza el período o la fecha de una asignación
- **THEN** el docente deja de recibir nuevos contextos operativos basados en ella y los registros históricos permanecen consultables según autorización

#### Scenario: Cambiar docente asignado
- **WHEN** un responsable sustituye una asignación por otra
- **THEN** el sistema cierra o marca la anterior según su estado, activa la nueva con su vigencia y audita ambas operaciones

### Requirement: Auditoría de asignaciones docentes
El sistema MUST auditar la creación, modificación, suspensión, cancelación y consulta sensible de asignaciones docentes con actor, IES, alcance, recurso, período, resultado y fecha.

#### Scenario: Asignación creada
- **WHEN** un responsable crea una asignación docente válida
- **THEN** el sistema registra el actor, la persona asignada, el programa, curso, grupo, período y vigencia

#### Scenario: Intento fuera de alcance
- **WHEN** un responsable intenta asignar un curso fuera de su alcance
- **THEN** el sistema rechaza y registra el intento sin crear una relación parcial

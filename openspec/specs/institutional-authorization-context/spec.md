# institutional-authorization-context Specification

## Purpose

Establece un contrato común para resolver el contexto institucional y autorizar cada operación sensible de RATIO con mínimo privilegio, separación entre IES y trazabilidad verificable.

## Requirements

### Requirement: Contexto institucional verificable
El sistema MUST resolver para cada operación sensible el usuario autenticado, la institución activa, la responsabilidad vigente, el alcance aplicable y el permiso requerido antes de acceder al recurso.

#### Scenario: Operación dentro del alcance
- **WHEN** una persona autenticada solicita un recurso perteneciente a su IES activa y existe una responsabilidad vigente con alcance y permiso compatibles
- **THEN** el sistema permite la operación y conserva el contexto resuelto para la auditoría

#### Scenario: Falta un componente del contexto
- **WHEN** la solicitud no tiene institución activa, responsabilidad vigente, alcance compatible o permiso requerido
- **THEN** el sistema rechaza la operación sin consultar ni revelar el recurso protegido

### Requirement: Denegación por defecto y separación de membresía
El sistema MUST tratar `UserInstitution`, `UserProgram`, la selección de contexto y el cargo declarado como relaciones informativas o de membresía, nunca como autorización suficiente.

#### Scenario: Usuario asociado sin responsabilidad
- **WHEN** una persona tiene una membresía activa en una IES pero no una asignación vigente para la acción solicitada
- **THEN** puede conservar su relación institucional, pero el sistema deniega el acceso privado o la mutación académica

#### Scenario: Cargo declarado sin asignación
- **WHEN** una persona declara ser director o coordinador sin una asignación institucional verificable
- **THEN** el sistema no deriva permisos de ese texto ni habilita capacidades de gobierno curricular

### Requirement: Aislamiento entre instituciones
El sistema MUST impedir que una responsabilidad, permiso, recurso o contexto de una IES sea utilizado para acceder a otra IES, salvo una capacidad multiinstitucional explícita, restringida y auditable.

#### Scenario: Director y docente en IES distintas
- **WHEN** una persona es directora en la IES A y docente asignada en la IES B
- **THEN** sus acciones de gobierno se limitan a la IES A y sus consultas docentes de la IES B se limitan a las asignaciones autorizadas

#### Scenario: Perfil docente en múltiples IES
- **WHEN** una persona tiene el perfil DOCENTE activo en más de una IES
- **THEN** conserva consulta curricular en modo lectura dentro de cada IES, y cambiar el contexto activo resuelve únicamente el catálogo, facultades, programas y permisos de la IES seleccionada

#### Scenario: Cargo administrativo y docencia en IES distintas
- **WHEN** una persona tiene un perfil administrativo con edición en la IES A y el perfil DOCENTE en la IES B
- **THEN** puede editar únicamente dentro del alcance administrativo de la IES A y consultar CurricIA en la IES B, sin heredar edición entre instituciones

#### Scenario: Identificador de otra IES
- **WHEN** una solicitud sustituye el identificador de institución, programa, curso o recurso por uno perteneciente a otra IES
- **THEN** el sistema rechaza la solicitud sin revelar si el identificador existe ni sus datos

### Requirement: Invalidación al cambiar de contexto
El sistema MUST invalidar permisos y recursos derivados del contexto anterior cuando la persona cambia de institución activa o cuando una asignación vence o se revoca.

#### Scenario: Cambio de institución activa
- **WHEN** una persona cambia de la IES A a la IES B
- **THEN** las páginas, acciones, APIs, archivos y respuestas posteriores se resuelven únicamente con las asignaciones válidas de la IES B

#### Scenario: Asignación revocada
- **WHEN** una asignación que sustentaba una sesión deja de estar vigente
- **THEN** la siguiente operación sensible se rechaza y el sistema no reutiliza permisos previamente resueltos

### Requirement: Aplicación uniforme en superficies sensibles
El sistema MUST aplicar el mismo contexto y decisión de autorización en páginas, Server Actions, APIs, búsquedas, descargas, exportaciones y servicios de IA.

#### Scenario: Acceso directo a API o archivo
- **WHEN** una persona intenta obtener por URL una API o archivo que no puede abrir desde la interfaz
- **THEN** el servidor aplica la misma autorización y rechaza la operación sin filtrar el contenido

#### Scenario: Solicitud a servicio de IA
- **WHEN** un módulo solicita contexto académico para generar o analizar contenido
- **THEN** el servicio recibe únicamente los recursos autorizados dentro de la IES, alcance y asignación docente de la solicitud

### Requirement: Auditoría de autorización
El sistema MUST registrar las decisiones sensibles permitidas y rechazadas con actor, institución, responsabilidad, alcance, recurso, acción, resultado, fecha y motivo seguro.

#### Scenario: Operación permitida
- **WHEN** una operación sensible es autorizada y ejecutada
- **THEN** se registra el contexto efectivo y el resultado sin almacenar secretos innecesarios

#### Scenario: Operación rechazada
- **WHEN** una persona intenta acceder fuera de su alcance
- **THEN** se registra el rechazo con información suficiente para investigación sin revelar datos del recurso protegido

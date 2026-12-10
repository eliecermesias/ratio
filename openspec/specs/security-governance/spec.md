# security-governance Specification

## Purpose

Proporciona un módulo de seguridad institucional para que RATIO administre usuarios, perfiles, responsabilidades y permisos de forma auditable y limitada por institución y alcance.

## Requirements

### Requirement: Acceso visible al módulo de seguridad
El sistema MUST mostrar el módulo de Seguridad a toda persona autenticada y permitirle consultar su propio acceso efectivo.

#### Scenario: Usuario consulta su acceso
- **WHEN** una persona autenticada abre Seguridad > Mi acceso
- **THEN** el sistema muestra sus perfiles, responsabilidades, permisos efectivos, institución y alcance vigentes

#### Scenario: Usuario sin permisos administrativos
- **WHEN** una persona sin permisos de gestión abre el módulo
- **THEN** puede consultar su acceso, pero las acciones administrativas aparecen como solo consulta o no disponibles

### Requirement: Perfiles con responsabilidades
El sistema MUST permitir que un perfil agrupe responsabilidades institucionales sin conceder permisos directamente al usuario.

#### Scenario: Crear perfil institucional
- **WHEN** un administrador autorizado crea un perfil para una institución
- **THEN** puede asociar responsabilidades vigentes y describir el propósito del perfil

#### Scenario: Perfil de plataforma
- **WHEN** un superadministrador configura un perfil de plataforma
- **THEN** el perfil puede aplicarse según sus permisos globales y permanece separado de los perfiles institucionales

### Requirement: Responsabilidades con permisos
El sistema MUST asociar permisos explícitos a cada responsabilidad y MUST resolver las capacidades efectivas a partir de esas asociaciones.

#### Scenario: Consultar permisos de una responsabilidad
- **WHEN** un administrador autorizado consulta una responsabilidad
- **THEN** el sistema muestra los permisos agrupados por módulo y su descripción

#### Scenario: Cargo sin permisos
- **WHEN** una responsabilidad no tiene un permiso asociado
- **THEN** el sistema no habilita la acción aunque el nombre de la responsabilidad sugiera autoridad

### Requirement: Asignación delimitada
El sistema MUST permitir asignar perfiles y responsabilidades a usuarios con institución, alcance, vigencia, estado y actor asignador.

#### Scenario: Asignar perfil a un usuario
- **WHEN** un administrador autorizado asigna un perfil a un usuario de su IES
- **THEN** la asignación queda limitada a la institución y alcance indicados, con fechas y auditoría

#### Scenario: Intentar asignar fuera del alcance
- **WHEN** un administrador intenta asignar un perfil para otra IES o programa no autorizado
- **THEN** el sistema rechaza la operación y registra el intento sin crear la asignación

### Requirement: Perfiles reutilizables y cardinalidad
El sistema MUST tratar los perfiles institucionales como catálogos reutilizables por IES y MUST impedir duplicar el mismo perfil activo para un usuario. Un usuario MAY tener varios perfiles con responsabilidad `DOCENTE`, pero MUST NOT tener más de un perfil activo con una responsabilidad distinta de `DOCENTE` dentro de la misma IES.

#### Scenario: Gestionar perfiles existentes
- **WHEN** un administrador abre la tabla de usuarios
- **THEN** el sistema precarga marcados los perfiles activos, permite marcar o desmarcar perfiles y guarda automáticamente cada cambio

#### Scenario: Segundo perfil no docente
- **WHEN** un usuario ya tiene un perfil no docente activo y se intenta asignar otro
- **THEN** el sistema deshabilita la opción o rechaza la operación sin crear una segunda asignación de cargo

#### Scenario: Perfil duplicado
- **WHEN** se intenta crear una segunda asignación activa del mismo perfil, usuario e IES
- **THEN** el sistema conserva una sola asignación activa y rechaza o ignora el duplicado

#### Scenario: Gestión con búsqueda y paginación
- **WHEN** un administrador consulta usuarios
- **THEN** puede filtrar en vivo por nombre/correo y paginar con 10, 15, 20 o todos los registros

### Requirement: Administración protegida y no elevación
El sistema MUST impedir que un usuario se asigne permisos a sí mismo o conceda capacidades superiores a las que puede delegar.

#### Scenario: Autoasignación
- **WHEN** un usuario intenta asignarse un perfil o responsabilidad
- **THEN** el sistema rechaza la solicitud salvo una política explícita de autoservicio limitada y no elevadora

#### Scenario: Delegación superior
- **WHEN** un administrador intenta conceder un permiso fuera de su capacidad de delegación
- **THEN** el sistema rechaza y audita la operación

### Requirement: Auditoría del módulo de seguridad
El sistema MUST auditar consultas administrativas, creación, edición, asignación, revocación y cambios de permisos.

#### Scenario: Cambio autorizado
- **WHEN** una operación administrativa modifica un perfil, responsabilidad o asignación
- **THEN** el sistema registra actor, institución, alcance, recurso, resultado, fecha y valores afectados sin secretos

#### Scenario: Cambio rechazado
- **WHEN** una operación administrativa no cumple la autorización o el alcance
- **THEN** el sistema registra el rechazo con un motivo seguro y no revela datos privados

# institution-context-selection Specification

## Purpose

Establece una IES activa y verificable para cada sesión, carga sus preferencias y evita que las páginas, módulos y operaciones mezclen instituciones.

## Requirements

### Requirement: Selección de IES posterior al acceso
El sistema MUST solicitar una IES activa después del inicio de sesión cuando la persona tenga más de una IES disponible o no exista un contexto válido.

#### Scenario: Usuario con varias IES
- **WHEN** una persona inicia sesión y tiene varias IES activas disponibles
- **THEN** el sistema dirige a una pantalla de selección ordenada alfabéticamente antes de abrir el dashboard

#### Scenario: Usuario con una sola IES
- **WHEN** una persona inicia sesión y tiene una única IES activa
- **THEN** el sistema establece esa IES como contexto y muestra la preparación del espacio antes de redirigir

### Requirement: Carga visible de preferencias
La pantalla de selección MUST comunicar el progreso de carga del contexto, preferencias, módulos y permisos mediante estados accesibles y una transición respetuosa de la preferencia de movimiento reducido.

#### Scenario: Preparar el espacio institucional
- **WHEN** la persona confirma una IES válida
- **THEN** el sistema muestra estados de preparación, evita acciones duplicadas y anuncia cuando el espacio está listo

#### Scenario: Movimiento reducido
- **WHEN** la persona tiene activa la preferencia de movimiento reducido
- **THEN** la preparación conserva la información de progreso sin animaciones no esenciales

### Requirement: Persistencia y validación del contexto
El sistema MUST persistir la IES activa y validar que pertenezca a una relación autorizada antes de servir datos o ejecutar acciones.

#### Scenario: Selección válida
- **WHEN** la persona selecciona una IES activa asociada a su cuenta
- **THEN** el sistema guarda el contexto, audita el cambio e invalida datos derivados del contexto anterior

#### Scenario: Selección manipulada
- **WHEN** una solicitud intenta establecer una IES no asociada o inactiva
- **THEN** el sistema rechaza la operación sin revelar información de la IES protegida

### Requirement: Cambio global de IES
El sistema MUST ofrecer un control global para cambiar la IES activa sin duplicar selectores institucionales en cada módulo.

#### Scenario: Cambiar de IES desde el shell
- **WHEN** la persona selecciona Cambiar IES en el encabezado o menú global
- **THEN** el sistema vuelve al selector contextual y, al confirmar, refresca los módulos con la nueva IES

#### Scenario: Operador de plataforma
- **WHEN** un superadministrador o desarrollador cambia de IES
- **THEN** puede elegir cualquier IES activa permitida por su rol, pero la selección queda explícita y auditada

### Requirement: CurricIA contextual
CurricIA MUST derivar la institución del contexto activo y mostrar únicamente programas asociados y activos de esa IES.

#### Scenario: Abrir CurricIA
- **WHEN** una persona abre CurricIA con una IES activa
- **THEN** el módulo no muestra un selector institucional y sus programas aparecen ordenados alfabéticamente

#### Scenario: Contexto cambia
- **WHEN** la persona cambia de IES desde el shell global
- **THEN** CurricIA actualiza el listado y la malla para la nueva IES sin conservar programas de la anterior

# user-ai-connections Specification

## Purpose

Definir conexiones personales y seguras a servicios de IA, con selección predeterminada y respaldo controlado.

## ADDED Requirements

### Requirement: Catálogo global de servicios de IA

El sistema SHALL mantener definiciones globales para Microsoft 365 Copilot, Gemini, ChatGPT/OpenAI, Claude y DeepSeek, administrables únicamente por el superadministrador y sin almacenar allí credenciales de usuarios.

#### Scenario: Servicio habilitado globalmente

- **WHEN** el superadministrador habilita una integración compatible
- **THEN** los usuarios pueden iniciar su conexión personal con ese servicio

#### Scenario: Servicio deshabilitado globalmente

- **WHEN** una integración está deshabilitada
- **THEN** no acepta nuevas conexiones ni ejecuciones y conserva las referencias existentes para posible recuperación

### Requirement: Conexiones personales múltiples

El sistema SHALL permitir que un usuario conecte simultáneamente cero o varios servicios y SHALL aislar cada conexión por identidad.

#### Scenario: Conectar dos servicios

- **WHEN** un usuario autoriza Gemini y registra una conexión ChatGPT/OpenAI válida
- **THEN** ambas conexiones quedan disponibles únicamente para ese usuario

#### Scenario: Consulta de otro usuario

- **WHEN** un usuario intenta leer o utilizar una conexión ajena
- **THEN** el sistema rechaza la operación sin revelar proveedor, estado ni credenciales

### Requirement: Autorización de IA independiente del inicio de sesión

El sistema SHALL tratar la autenticación Microsoft o Google y la autorización de Copilot o Gemini como relaciones independientes.

#### Scenario: Ingreso con Google sin Gemini conectado

- **WHEN** un usuario inicia sesión con Google pero no autoriza una conexión Gemini
- **THEN** puede usar RATIO pero Gemini permanece no disponible

#### Scenario: Ingreso local con Gemini conectado

- **WHEN** un usuario autenticado localmente autoriza Gemini
- **THEN** puede usar esa conexión sin cambiar su método de inicio de sesión

### Requirement: Métodos de conexión compatibles y verificables

Cada adaptador SHALL declarar sus métodos compatibles, como OAuth delegado o clave API, y SHALL verificar autorización, licencia y capacidades antes de marcar una conexión como disponible.

#### Scenario: Copilot autorizado y licenciado

- **WHEN** Microsoft completa el consentimiento delegado y confirma las capacidades requeridas
- **THEN** la conexión Copilot queda disponible

#### Scenario: Suscripción sin integración programática

- **WHEN** el usuario tiene una suscripción comercial pero el proveedor no ofrece autorización programática compatible
- **THEN** el sistema explica la limitación y no simula una conexión funcional

### Requirement: Custodia y revocación de secretos

El sistema SHALL cifrar tokens y claves con referencias opacas, SHALL ocultarlos en lecturas y registros, y SHALL permitir revocación por el propietario.

#### Scenario: Guardar una clave válida

- **WHEN** el usuario registra una clave de proveedor
- **THEN** el sistema cifra el secreto y devuelve únicamente estado y metadatos no sensibles

#### Scenario: Revocar una conexión

- **WHEN** el propietario revoca una conexión
- **THEN** el sistema inutiliza el secreto, limpia su selección predeterminada o de respaldo y audita sin incluirlo

### Requirement: Servicio predeterminado y respaldo únicos

El usuario SHALL poder seleccionar como máximo un servicio predeterminado global y un respaldo diferente entre sus conexiones disponibles.

#### Scenario: Selección válida

- **WHEN** el usuario elige una conexión disponible como predeterminada y otra como respaldo
- **THEN** las selecciones reemplazan atómicamente las anteriores

#### Scenario: Misma conexión para ambos roles

- **WHEN** el usuario intenta elegir la misma conexión como predeterminada y respaldo
- **THEN** el sistema rechaza la configuración y conserva la anterior

### Requirement: Respaldo automático seguro y visible

El sistema SHALL usar el respaldo solo ante fallos técnicos, autorización expirada o cuota agotada, SHALL notificar el cambio y SHALL conservar trazabilidad.

#### Scenario: Fallo técnico recuperable

- **WHEN** el servicio predeterminado falla técnicamente y existe respaldo disponible
- **THEN** el sistema reintenta mediante el respaldo e informa al usuario qué servicio respondió

#### Scenario: Rechazo de seguridad o política

- **WHEN** el servicio predeterminado rechaza una solicitud por seguridad, política o validación
- **THEN** el sistema no usa el respaldo para eludir el rechazo

### Requirement: Minimización de contexto y auditoría

Toda ejecución SHALL enviar únicamente contexto académico autorizado y SHALL auditar proveedor, conexión opaca, resultado y motivo de respaldo sin prompts privados, contenido sensible ni secretos.

#### Scenario: Ejecución en una IES activa

- **WHEN** un módulo solicita IA con contexto autorizado de la IES activa
- **THEN** el resolver usa una conexión del usuario y registra metadatos permitidos sin mezclar otra IES


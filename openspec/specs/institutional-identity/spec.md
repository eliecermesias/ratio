# institutional-identity Specification

## Purpose

Permitir cuentas individuales multi-IES y cuentas corporativas aisladas por una identidad institucional federada, con asociaciones automáticas basadas en evidencia oficial verificable.

## Requirements

### Requirement: Elección de modalidad de cuenta
El sistema MUST permitir crear una cuenta individual o, cuando exista una coincidencia institucional válida, una cuenta corporativa, y MUST explicar el alcance de datos e instituciones de cada modalidad antes de confirmar.

#### Scenario: Crear cuenta individual
- **WHEN** una persona elige la modalidad individual durante el registro
- **THEN** el sistema crea una cuenta que puede vincular varias IES mediante el flujo de selección personal

#### Scenario: Crear cuenta corporativa elegible
- **WHEN** una persona autenticada con Microsoft o Google elige la modalidad corporativa y su dominio coincide de forma única con una IES
- **THEN** el sistema crea una cuenta limitada a esa institución y muestra la IES asignada antes de continuar

#### Scenario: Modalidad corporativa no elegible
- **WHEN** una persona solicita una cuenta corporativa sin una identidad federada verificada o sin una coincidencia institucional suficiente
- **THEN** el sistema no crea la asociación corporativa y ofrece continuar como cuenta individual o esperar revisión

### Requirement: Identidad federada institucional verificada
El sistema MUST aceptar Microsoft y Google como proveedores federados y MUST basar una cuenta corporativa en el emisor, identificador externo y correo verificado, no solo en un dominio escrito por el usuario.

#### Scenario: Correo federado verificado
- **WHEN** el proveedor devuelve una identidad válida con correo verificado
- **THEN** el sistema conserva el emisor y el identificador externo necesarios para reconocer esa cuenta en futuros accesos

#### Scenario: Correo no verificado
- **WHEN** el proveedor no confirma la dirección de correo presentada
- **THEN** el sistema impide usarla para crear o reasignar una cuenta corporativa

#### Scenario: Dominio escrito manualmente
- **WHEN** una persona escribe un dominio o una IES sin demostrar una identidad federada correspondiente
- **THEN** el sistema no activa una relación dominio-IES ni concede acceso corporativo

### Requirement: Asociación automática con evidencia de confianza alta
El sistema MUST vincular una cuenta corporativa automáticamente solo cuando el dominio federado tenga una coincidencia única de confianza alta con una IES activa.

#### Scenario: Primera coincidencia única
- **WHEN** el primer usuario corporativo inicia sesión con un dominio que coincide con evidencia oficial única y de confianza alta
- **THEN** el sistema activa la relación, vincula la cuenta a esa IES y registra las evidencias utilizadas

#### Scenario: Evidencia media o contradictoria
- **WHEN** el dominio solo tiene evidencia media, corresponde a varias IES no relacionadas o contradice otra fuente
- **THEN** el sistema no decide automáticamente y crea un caso pendiente de revisión sin revelar datos institucionales

#### Scenario: Dominio público de correo
- **WHEN** la dirección usa un proveedor público o un dominio excluido por la plataforma
- **THEN** el sistema no lo trata como dominio corporativo aunque aparezca en una fuente de contacto

### Requirement: Aislamiento de la cuenta corporativa
El sistema MUST mantener cada cuenta corporativa vinculada a una sola IES y MUST impedir que agregue, active o consulte otra institución.

#### Scenario: Operación dentro de la IES corporativa
- **WHEN** una cuenta corporativa ejecuta una operación académica bajo la IES asignada
- **THEN** el sistema valida esa asociación y filtra todos los datos por usuario e institución

#### Scenario: Intento de agregar otra IES
- **WHEN** una cuenta corporativa intenta seleccionar o activar una institución diferente
- **THEN** el sistema rechaza la operación y mantiene intacto su único contexto corporativo

#### Scenario: Identificador institucional manipulado
- **WHEN** una solicitud corporativa incluye un `institution_id` distinto del asignado
- **THEN** el sistema rechaza el acceso sin confirmar la existencia ni los datos de la otra IES

#### Scenario: Entrada Instituciones en Configuración
- **WHEN** una cuenta corporativa abre Configuración > Instituciones
- **THEN** el sistema presenta únicamente la IES asignada en modo de consulta, mientras una cuenta individual conserva las acciones multi-IES autorizadas

### Requirement: Separación de identidades de una misma persona
El sistema MUST mantener como cuentas independientes las identidades institucionales y personales diferentes, aunque pertenezcan a la misma persona o compartan datos de perfil.

#### Scenario: Dos correos institucionales
- **WHEN** una persona inicia sesión con cuentas verificadas de dos IES diferentes
- **THEN** el sistema crea o recupera dos cuentas corporativas separadas y cada sesión muestra únicamente su propia IES

#### Scenario: Cuenta individual y corporativa
- **WHEN** una persona dispone de una cuenta individual y otra corporativa
- **THEN** sus membresías, datos académicos, preferencias e integraciones permanecen separados

#### Scenario: Coincidencia de correo entre proveedores
- **WHEN** dos identidades presentan el mismo correo pero no fueron vinculadas explícitamente desde una sesión autenticada
- **THEN** el sistema no las fusiona automáticamente

### Requirement: Privilegios mínimos en la primera activación
El sistema MUST tratar al primer usuario que activa una coincidencia dominio-IES como un miembro corporativo ordinario y MUST impedir que esa activación conceda administración institucional o global.

#### Scenario: Primer inicio corporativo
- **WHEN** una coincidencia de confianza alta se activa durante el registro del primer usuario
- **THEN** el sistema crea únicamente la pertenencia corporativa básica y audita quién produjo la activación

#### Scenario: Intento de administrar el dominio
- **WHEN** ese usuario intenta aprobar otras evidencias, cambiar la IES del dominio o administrar cuentas corporativas
- **THEN** el sistema exige un permiso administrativo independiente y rechaza la operación

### Requirement: Fallo seguro de autenticación federada
El sistema MUST conservar los métodos de acceso existentes y MUST responder de forma segura cuando Microsoft o Google no estén disponibles, revoquen la autorización o bloqueen aplicaciones externas.

#### Scenario: Proveedor temporalmente indisponible
- **WHEN** un inicio federado no puede completarse por un fallo del proveedor
- **THEN** el sistema no crea una cuenta parcial y muestra un mensaje recuperable sin exponer tokens ni detalles internos

#### Scenario: Cuenta individual con método alternativo
- **WHEN** una cuenta individual tiene otro método de acceso válido y un proveedor federado falla
- **THEN** el sistema permite utilizar ese método sin alterar sus membresías existentes

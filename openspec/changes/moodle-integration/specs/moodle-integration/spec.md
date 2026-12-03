# Delta de especificación

## Purpose

Permitir conexiones seguras entre usuarios de RATIO y las plataformas Moodle de sus IES, diferenciando niveles académicos y preservando el aislamiento institucional.

## ADDED Requirements

### Requirement: Registro de instancias Moodle por IES
El sistema MUST permitir registrar una o varias instancias Moodle por institución con nombre, URL segura, estado, versión conocida y método de integración disponible.

#### Scenario: Registrar dos plataformas institucionales
- **WHEN** una IES utiliza Moodle separados para pregrado y posgrado
- **THEN** el sistema conserva ambas instancias bajo la misma institución sin mezclar sus configuraciones

#### Scenario: URL duplicada
- **WHEN** se intenta registrar nuevamente la misma URL normalizada para una IES
- **THEN** el sistema rechaza el duplicado y conserva la configuración existente

#### Scenario: Instancia no configurada
- **WHEN** un usuario intenta conectar Moodle en una IES sin instancia habilitada
- **THEN** el sistema informa que la integración institucional todavía no está disponible y no solicita credenciales

### Requirement: Alcance de nivel académico
El sistema MUST permitir clasificar una instancia como pregrado, posgrado, compartida u otro alcance definido, y MUST determinar el nivel de un curso compartido mediante su vínculo académico.

#### Scenario: Instancia exclusiva de pregrado
- **WHEN** una instancia está configurada exclusivamente para pregrado
- **THEN** el sistema solo permite vincular sus cursos con programas compatibles con ese nivel

#### Scenario: Instancia compartida
- **WHEN** una misma plataforma Moodle contiene cursos de pregrado y posgrado
- **THEN** el sistema conserva una sola instancia y muestra el nivel derivado del programa vinculado a cada curso

#### Scenario: Nivel incompatible
- **WHEN** se intenta vincular un curso con un programa cuyo nivel contradice el alcance de la instancia
- **THEN** el sistema rechaza el vínculo e identifica la incompatibilidad

### Requirement: Conexión autorizada por usuario
El sistema MUST conectar a cada usuario mediante un mecanismo habilitado por la instancia y MUST operar únicamente con los permisos que Moodle le conceda.

#### Scenario: Autorización OAuth exitosa
- **WHEN** una instancia admite OAuth y el usuario aprueba el acceso solicitado
- **THEN** el sistema registra la conexión y permite consultar únicamente los recursos autorizados para ese usuario

#### Scenario: Servicio web institucional
- **WHEN** la IES habilita un servicio web compatible como alternativa
- **THEN** el sistema valida la conexión y limita sus operaciones al conjunto de funciones configurado

#### Scenario: Consentimiento rechazado o expirado
- **WHEN** el usuario rechaza la autorización o la conexión deja de ser válida
- **THEN** el sistema marca la conexión como desconectada y no intenta acceder con credenciales anteriores

### Requirement: Aislamiento institucional de Moodle
El sistema MUST permitir conexiones únicamente con instancias pertenecientes a una IES autorizada para la cuenta activa.

#### Scenario: Entrada desde Configuración
- **WHEN** un usuario abre Configuración > Moodle e integraciones
- **THEN** el sistema resuelve la IES activa y muestra únicamente instancias, conexiones y estados autorizados para ese contexto

#### Scenario: Cuenta corporativa
- **WHEN** una cuenta corporativa abre la configuración Moodle
- **THEN** el sistema muestra exclusivamente las instancias habilitadas de su única IES

#### Scenario: Cuenta individual multi-IES
- **WHEN** una cuenta individual tiene varias IES vinculadas
- **THEN** el sistema permite conectar instancias separadas para cada pertenencia activa y mantiene sus cursos bajo el contexto correspondiente

#### Scenario: Intento entre instituciones
- **WHEN** una solicitud usa una conexión, instancia o curso perteneciente a otra IES
- **THEN** el sistema rechaza el acceso y no revela datos del Moodle ajeno

### Requirement: Descubrimiento de cursos accesibles
El sistema MUST permitir consultar los cursos que Moodle expone al usuario conectado y MUST conservar únicamente metadatos mínimos necesarios para mostrarlos y vincularlos.

#### Scenario: Consultar cursos autorizados
- **WHEN** un usuario con conexión válida solicita actualizar sus cursos
- **THEN** el sistema muestra los cursos que Moodle autoriza con identificador remoto, nombre, estado y enlace de origen

#### Scenario: Curso retirado en Moodle
- **WHEN** un curso previamente descubierto deja de aparecer en una consulta válida
- **THEN** el sistema lo marca como no disponible sin reasignarlo ni eliminar silenciosamente su historial de vínculo

#### Scenario: Moodle indisponible
- **WHEN** la instancia no responde o excede el tiempo permitido
- **THEN** el sistema conserva la última información válida, muestra un estado temporal y no confunde el fallo con una revocación

### Requirement: Vinculación de cursos Moodle con programas
El sistema MUST permitir vincular un curso remoto con un programa autorizado de la misma IES y MUST impedir relaciones cruzadas o ambiguas.

#### Scenario: Vínculo compatible
- **WHEN** un usuario selecciona un programa de la misma IES y nivel compatible
- **THEN** el sistema guarda la relación y muestra el curso dentro del contexto institucional y programático correspondiente

#### Scenario: Programa de otra IES
- **WHEN** se intenta vincular el curso con un programa perteneciente a otra institución
- **THEN** el sistema rechaza la operación sin modificar vínculos existentes

#### Scenario: Acceso directo al origen
- **WHEN** el usuario abre un curso vinculado
- **THEN** el sistema ofrece un enlace seguro hacia la instancia Moodle original sin exponer tokens en la URL

### Requirement: Custodia y revocación de credenciales Moodle
El sistema MUST proteger tokens y secretos, excluirlos de clientes, logs y auditorías, y permitir revocar una conexión sin perder la trazabilidad mínima.

#### Scenario: Guardar una autorización
- **WHEN** Moodle entrega credenciales de acceso o renovación
- **THEN** el sistema las protege antes de persistirlas y devuelve al cliente solo el estado y la identidad visible de la conexión

#### Scenario: Revocar una conexión
- **WHEN** el usuario desconecta Moodle
- **THEN** el sistema invalida o elimina el material utilizable, impide nuevas consultas y conserva un evento de auditoría sin secretos

#### Scenario: Token presente en respuesta o log
- **WHEN** se construye una respuesta, error o evento técnico de Moodle
- **THEN** el sistema aplica una lista permitida que excluye tokens, secretos y cabeceras de autorización

### Requirement: Alcance inicial de solo consulta y enlace
El sistema MUST limitar la primera integración a conexión, consulta de cursos, vinculación y acceso al origen, sin modificar cursos ni importar calificaciones o contenidos académicos.

#### Scenario: Intento de modificar Moodle
- **WHEN** una operación solicita crear, editar o eliminar un curso remoto desde RATIO
- **THEN** el sistema informa que esa capacidad no está habilitada y no invoca una mutación en Moodle

#### Scenario: Solicitud de calificaciones o contenido masivo
- **WHEN** una operación intenta importar notas, actividades, archivos o contenidos completos
- **THEN** el sistema rechaza el alcance no autorizado y conserva la conexión disponible para las funciones permitidas

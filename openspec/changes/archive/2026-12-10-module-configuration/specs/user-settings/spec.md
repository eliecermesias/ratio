# user-settings Specification

## Purpose

Definir la configuración personal, multilenguaje, accesible y aislada de cada usuario.

## ADDED Requirements

### Requirement: Navegación protegida del módulo Configuración

El sistema SHALL ofrecer exactamente las entradas Perfil, Preferencias e idioma, Instituciones, Notificaciones, Accesibilidad, Cuenta y seguridad, Servicios de IA, y Moodle e integraciones, con rutas protegidas y navegación adaptable.

#### Scenario: Abrir una opción

- **WHEN** un usuario autenticado selecciona una opción
- **THEN** el sistema muestra la ruta correspondiente y conserva el contexto

#### Scenario: Acceso sin sesión

- **WHEN** una persona sin sesión abre una ruta de configuración
- **THEN** el sistema redirige al inicio de sesión sin exponer datos

#### Scenario: Integración todavía no disponible

- **WHEN** una entrada depende de una capacidad aún no habilitada para la cuenta o IES
- **THEN** el sistema conserva la entrada visible, explica su estado y no ofrece acciones inválidas

### Requirement: Gestión del perfil propio

El usuario SHALL poder actualizar únicamente los campos permitidos de su propio perfil con validación de servidor.

#### Scenario: Actualización válida

- **WHEN** el usuario guarda datos permitidos válidos
- **THEN** el sistema persiste los cambios y confirma el resultado

#### Scenario: Intento sobre otro perfil

- **WHEN** una solicitud intenta modificar otra identidad
- **THEN** el sistema la rechaza y audita el intento

### Requirement: Interfaz en español e inglés

El sistema SHALL ofrecer `es-CO` y `en`, SHALL usar `es-CO` como idioma inicial y SHALL persistir la preferencia explícita del usuario.

#### Scenario: Primer ingreso sin preferencia

- **WHEN** un usuario no tiene idioma guardado
- **THEN** la interfaz se presenta en español de Colombia

#### Scenario: Cambiar a inglés

- **WHEN** el usuario selecciona inglés
- **THEN** la navegación siguiente, los mensajes y componentes se presentan en inglés

#### Scenario: Preferencia persistente

- **WHEN** el usuario vuelve a iniciar sesión en otro dispositivo
- **THEN** el sistema aplica su idioma guardado después de autenticarlo

### Requirement: Localización completa y segura

El sistema SHALL localizar textos, errores, fechas, horas, números, estados y etiquetas de accesibilidad mediante catálogos tipados, sin traducción automática en tiempo de ejecución.

#### Scenario: Error de validación en inglés

- **WHEN** la preferencia activa es inglés y una acción falla por validación
- **THEN** el mensaje se renderiza en inglés sin exponer detalles internos

#### Scenario: Clave ausente

- **WHEN** falta una clave en el catálogo inglés
- **THEN** la verificación de catálogos falla antes del despliegue

### Requirement: Preferencias personales y contexto inicial

El usuario SHALL poder guardar preferencias válidas y una IES inicial únicamente entre sus pertenencias autorizadas.

#### Scenario: Guardar contexto válido

- **WHEN** el usuario elige una IES vinculada
- **THEN** el sistema la persiste para su identidad

#### Scenario: Pérdida de pertenencia preferida

- **WHEN** la IES inicial deja de estar autorizada
- **THEN** el sistema elimina esa selección y solicita un contexto válido

### Requirement: Gestión contextual de instituciones

La entrada Instituciones SHALL respetar la modalidad de cuenta y SHALL delegar las operaciones de pertenencia al dominio institucional autorizado.

#### Scenario: Cuenta individual

- **WHEN** una cuenta individual abre Instituciones
- **THEN** el sistema permite consultar y administrar sus múltiples IES vinculadas y seleccionar el contexto activo

#### Scenario: Cuenta corporativa

- **WHEN** una cuenta corporativa abre Instituciones
- **THEN** el sistema muestra únicamente su IES asignada en modo de consulta y no permite agregar, cambiar ni activar otra institución

### Requirement: Preferencias de notificación

El usuario SHALL configurar canales y categorías opcionales sin desactivar avisos obligatorios de seguridad o cumplimiento.

#### Scenario: Desactivar aviso obligatorio

- **WHEN** el usuario intenta desactivar una categoría obligatoria
- **THEN** el sistema rechaza el cambio y explica la restricción en el idioma activo

### Requirement: Preferencias de accesibilidad

El sistema SHALL persistir y aplicar contraste, reducción de movimiento y densidad, manteniendo accesibilidad en ambos idiomas.

#### Scenario: Aplicar reducción de movimiento

- **WHEN** el usuario activa reducción de movimiento
- **THEN** la interfaz evita animaciones no esenciales en sesiones actuales y futuras

### Requirement: Consulta de métodos de acceso

El usuario SHALL consultar sus métodos de inicio de sesión sin revelar tokens ni confundirlos con conexiones de IA.

#### Scenario: Proveedor externo y conexión de IA

- **WHEN** el usuario consulta Acceso
- **THEN** Microsoft o Google aparecen como autenticación y la IA se administra en su sección independiente

### Requirement: Cambio seguro de contraseña local

Una cuenta con credencial local SHALL poder cambiarla verificando la contraseña actual; una cuenta exclusivamente federada no SHALL mostrar esta operación.

#### Scenario: Cambio válido

- **WHEN** el usuario demuestra su contraseña actual y la nueva cumple la política
- **THEN** el sistema reemplaza el hash e invalida las sesiones requeridas

### Requirement: Administración de sesiones activas

El usuario SHALL poder consultar sesiones activas con metadatos mínimos, cerrar una sesión específica y cerrar todas las demás sesiones.

#### Scenario: Cerrar otras sesiones

- **WHEN** el usuario confirma cerrar las demás sesiones
- **THEN** el sistema revoca todas salvo la actual y audita la acción sin almacenar credenciales ni ubicación precisa

### Requirement: Recuperación y autenticación reforzada

El sistema SHALL ofrecer recuperación segura para cuentas elegibles y SHALL permitir MFA o passkeys cuando el método de acceso y la capacidad desplegada lo soporten.

#### Scenario: Recuperación sin revelar existencia

- **WHEN** una persona solicita recuperar una cuenta por correo
- **THEN** el sistema responde de forma uniforme, emite un token de uso único y vencimiento corto solo si corresponde, y no revela si la cuenta existe

#### Scenario: Activar un segundo factor

- **WHEN** un usuario autenticado completa la verificación requerida para MFA o passkey
- **THEN** el sistema registra el método, entrega códigos de recuperación cuando apliquen y exige una nueva verificación para operaciones sensibles

### Requirement: Privacidad, exportación y desactivación

El usuario SHALL poder solicitar una exportación de sus datos personales y SHALL poder desactivar su cuenta, respetando obligaciones de retención académica, legal y de auditoría.

#### Scenario: Exportación personal

- **WHEN** el usuario solicita una exportación y supera la verificación reforzada
- **THEN** el sistema genera un paquete limitado a sus datos exportables, con caducidad y auditoría de acceso

#### Scenario: Desactivación con datos retenidos

- **WHEN** el usuario confirma la desactivación
- **THEN** el sistema revoca sesiones y conexiones utilizables, bloquea nuevos accesos y explica qué datos deben conservarse y por cuánto tiempo

### Requirement: Acceso a Moodle e integraciones

La entrada Moodle e integraciones SHALL mostrar las conexiones disponibles para el contexto institucional y SHALL delegar su operación a la capacidad `moodle-integration`.

#### Scenario: Abrir Moodle desde Configuración

- **WHEN** el usuario abre Moodle e integraciones
- **THEN** el sistema muestra únicamente instancias y conexiones autorizadas para su IES activa, o un estado explicativo si no hay integración disponible

### Requirement: Persistencia aislada y errores recuperables

Las lecturas y escrituras SHALL estar ligadas a la identidad autenticada y SHALL conservar el último estado válido ante un fallo.

#### Scenario: Fallo al guardar

- **WHEN** una actualización no puede completarse
- **THEN** el sistema conserva la configuración anterior y muestra un error localizado recuperable


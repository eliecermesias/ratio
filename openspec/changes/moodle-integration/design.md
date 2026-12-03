# Diseño

## Contexto

Véase `proposal.md` para la motivación. RATIO no tiene hoy modelos LMS ni clientes Moodle. Las IES pueden operar versiones y configuraciones diferentes: algunas exponen OAuth 2 para clientes externos, otras solo servicios web con tokens, y otras no permiten integraciones. Una misma IES puede separar pregrado/posgrado por URL o alojarlos juntos.

El catálogo ya diferencia IES, programas y nivel académico. Las cuentas individuales pueden tener varias pertenencias; las corporativas previstas por `institutional-federated-identity` quedan limitadas a una institución.

## Objetivos / No objetivos

**Objetivos:**

- Representar varias instancias Moodle por IES sin asumir una topología única.
- Operar con autorización por usuario y capacidades detectadas/configuradas por instancia.
- Descubrir cursos accesibles, clasificarlos y vincularlos con programas compatibles.
- Mantener tokens fuera del cliente y datos de Moodle aislados por usuario e institución.
- Degradar de forma segura cuando una instalación no soporte integración.

**No objetivos:**

- Administrar el tenant, instalar plugins o habilitar servicios en Moodle automáticamente.
- Crear o editar cursos remotos, importar calificaciones o replicar contenidos en esta fase.
- Unificar identidades entre Moodle y RATIO por coincidencia de correo.
- Prometer el mismo conjunto de funciones para todas las versiones/configuraciones.

## Decisiones

### 1. Instancia y alcance académico como conceptos separados

`MoodleInstance` pertenecerá a `Institution` y conservará nombre, URL normalizada, versión conocida, estado, modo de autenticación y capacidades habilitadas. `MoodleInstanceScope` representará `UNDERGRADUATE`, `POSTGRADUATE`, `SHARED` u `OTHER`.

Una instancia `SHARED` no duplica cursos: el nivel se deriva del `AcademicProgramCatalogEntry` vinculado. Una instancia exclusiva rechaza programas incompatibles. Se descarta asumir una URL fija por nivel porque muchas IES usan una sola instalación.

### 2. Adaptadores por capacidad

Un contrato `MoodleAdapter` expondrá operaciones de prueba, identidad actual, listado paginado de cursos y construcción de enlace seguro. Cada adaptador declarará capacidades; el servicio no invocará operaciones ausentes.

El primer conjunto admitirá OAuth 2 cuando la instalación registre a RATIO como cliente y servicios web cuando la administración entregue un mecanismo autorizado. La versión/configuración, no una etiqueta global, determina qué adaptador puede utilizarse.

Se descarta automatizar scraping o reutilizar cookies del navegador porque es frágil, difícil de auditar y evita los controles de Moodle.

### 3. Conexión por usuario e instancia

`MoodleUserConnection` relacionará usuario, IES e instancia con identificador remoto, nombre visible, estado, scopes/capacidades, material protegido y fechas de validación. La clave única por usuario e instancia evita conexiones duplicadas; una reconexión rota el material anterior.

OAuth usa autorización con `state`, PKCE cuando corresponda y callback ligado a la sesión. Los servicios web almacenan el token detrás del mismo límite cifrado de secretos. La interfaz nunca recibe access/refresh tokens.

Se descarta reutilizar los tokens de inicio de sesión de Microsoft/Google: autentican contra otro emisor y no prueban acceso al Moodle específico.

### 4. Autorización derivada del contexto RATIO

Antes de conectar o consultar, el servidor valida sesión, modalidad de cuenta, pertenencia activa, institución de la instancia y disponibilidad institucional. Una cuenta corporativa solo usa su IES; una individual puede mantener conexiones separadas por cada pertenencia activa. Cambiar de contexto no mueve cursos ni tokens.

La respuesta se filtra por `userId + institutionId + instanceId`. Los identificadores enviados por formularios son referencias, nunca autoridad.

### 5. Espejo mínimo de cursos

`MoodleCourse` conserva por conexión/instancia el identificador remoto, nombre, nombre corto, URL, estado y `lastSeenAt`; no almacena contenidos, actividades ni calificaciones. Una consulta válida actualiza metadatos y marca como no disponibles los ausentes sin borrarlos.

`MoodleCourseProgramLink` relaciona el curso con un programa RATIO de la misma IES y conserva quién/cuándo vinculó. La validación comprueba el scope de instancia y el nivel del programa. Se descarta inferir automáticamente el programa solo por nombre; se podrán sugerir coincidencias, pero el usuario confirma.

### 6. Enlaces sin credenciales

El acceso al origen utiliza la URL canónica validada de la instancia/curso. No añade tokens a query strings. Si Moodle exige una sesión independiente, el usuario inicia sesión allí; una futura capacidad SSO necesitará un contrato separado.

### 7. Cifrado, rotación y auditoría

Las credenciales usarán un almacén de secretos versionado y reemplazable. Si `module-configuration` entrega primero ese límite, se reutilizará; de lo contrario, Moodle implementará el mismo contrato compartido, no una segunda convención incompatible. La rotación admite claves anteriores durante la transición o recifrado explícito.

Auditoría usa listas permitidas: usuario, institución, instancia, operación, resultado y códigos normalizados. Excluye tokens, cabeceras, respuestas completas y contenido de cursos.

### 8. Sincronización bajo demanda y controlada

La consulta inicial y el botón de actualización ejecutan un fetch paginado con límites, timeout y backoff acotado. El sistema conserva la última copia válida ante fallos. No se añade una sincronización automática agresiva hasta medir tamaños, límites y comportamiento de las IES.

## Riesgos / Compensaciones

- **[Heterogeneidad de versiones/plugins]** → adaptadores por capacidad, prueba de conexión y mensajes explícitos sobre funciones no disponibles.
- **[La IES no habilita APIs]** → mostrar integración no configurada y conservar acceso mediante enlace normal, sin scraping.
- **[Tokens de larga duración comprometidos]** → cifrado autenticado, mínimo alcance, revocación, rotación y exclusión de logs.
- **[Cursos con nombres iguales]** → identidad por instancia e identificador remoto; vínculo confirmado con programa.
- **[Nivel académico mal clasificado]** → validar contra el programa RATIO y permitir instancia compartida.
- **[Moodle remoto lento]** → paginación, timeouts, copia mínima y estado temporal sin borrar datos.

## Plan de migración

1. Añadir modelos de instancia, conexión, curso y vínculo sin afectar datos actuales.
2. Publicar administración de instancias deshabilitadas por defecto y probar adaptadores con fixtures/servidores de prueba.
3. Habilitar una IES piloto y validar OAuth o servicios web con permisos mínimos.
4. Publicar conexión personal, listado de cursos y vínculos de solo lectura.
5. Ampliar gradualmente a otras versiones/IES según capacidades verificadas.

Para rollback se deshabilitan instancias y rutas de integración, se revocan credenciales utilizables y se conservan metadatos/auditoría. Moodle y los datos académicos propios de RATIO permanecen intactos.

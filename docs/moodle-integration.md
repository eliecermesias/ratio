# Integración Moodle

## Registro institucional

Un superadministrador registra cada plataforma desde **Configuración → Moodle e integraciones**. Usa una URL HTTPS canónica, el alcance Pregrado, Posgrado, Compartido u Otro, y el método Solo enlace o Servicio web. El registro no habilita credenciales de administración ni realiza cambios remotos.

Para Servicio web, la administración de Moodle debe habilitar el protocolo REST, crear un servicio con lectura de identidad y cursos, y generar para cada persona un token con esos permisos mínimos. RATIO verifica `core_webservice_get_site_info` y la consulta de cursos antes de guardar la conexión. El token se cifra con el almacén de secretos compartido de RATIO y no se devuelve al navegador.

Variables requeridas para cifrado: `RATIO_SECRET_ACTIVE_VERSION` y `RATIO_SECRET_KEYRING`, con un anillo JSON de claves de 32 bytes codificadas en base64. Mantén una clave anterior durante rotaciones hasta volver a cifrar o retirar las credenciales asociadas.

## Uso personal

En **Configuración → Moodle e integraciones**, selecciona la IES activa, conecta el token personal, sincroniza cursos y revoca la conexión cuando deje de ser necesaria. RATIO conserva solo metadatos de cursos (nombre, identificador remoto, URL de origen y disponibilidad). El acceso al curso usa Moodle; RATIO no importa contenidos ni calificaciones.

Los cursos se pueden vincular con programas activos de la misma IES. Las instancias exclusivas de Pregrado o Posgrado rechazan programas de un nivel diferente. Para una instancia Compartida, el nivel se toma del programa elegido.

## Límites actuales

- El método implementado para conexión personal es servicio web REST. OAuth 2 aparece en el modelo, pero requiere completar el flujo de autorización y registrar endpoints/clientes para cada instalación antes de habilitarlo.
- La sincronización consulta los cursos visibles por Moodle y limita el resultado a 1.000 elementos; no altera cursos remotos.
- Las plataformas con solo enlace se pueden abrir, pero no sincronizan cursos desde RATIO.
- La URL debe ser HTTPS y no puede resolver a loopback, redes privadas o direcciones locales. Las redirecciones remotas no se siguen.

# Identidad institucional federada y catálogo

## Alcance y decisiones

RATIO no se conecta al tenant de Microsoft 365 o Google Workspace de las IES. Google y Microsoft sirven como proveedores de inicio de sesión y entregan una identidad federada; no conceden acceso a Copilot, Gemini ni a plataformas Moodle. Las cuentas de IA se configuran por separado en Configuración > IA.

Cada persona elige en el primer ingreso:

- **Cuenta individual:** puede asociar varias IES y elegir el contexto activo.
- **Cuenta corporativa:** queda limitada a la IES asignada; la primera membresía usa el rol DOCENTE. No puede cambiar de IES desde su configuración.

La membresía no equivale a autorización académica. `UserInstitution` y `UserProgram` representan relación o selección personal; las capacidades privadas requieren una responsabilidad institucional o una asignación docente vigente con institución, alcance, vigencia y permisos compatibles. Una misma persona puede tener DOCENTE en varias IES y combinarlo con un perfil administrativo en otra: las asignaciones se evalúan de forma independiente por `institutionId` y el perfil DOCENTE permite consulta de CurricIA, nunca edición por sí solo.

GitHub y credenciales locales siguen disponibles. El enlace implícito de cuentas por coincidencia de correo está desactivado para proveedores OAuth.

## Configuración de OAuth

Definir en el entorno de despliegue:

- `AUTH_SECRET`
- `AUTH_GOOGLE_ID` y `AUTH_GOOGLE_SECRET` para Google
- `AUTH_MICROSOFT_ENTRA_ID_ID` y `AUTH_MICROSOFT_ENTRA_ID_SECRET` para Microsoft
- Opcionalmente `AUTH_MICROSOFT_ENTRA_ID_ISSUER` para fijar el issuer/tenant

Registrar en cada consola OAuth la URL de callback de Auth.js del entorno, normalmente `https://<dominio>/api/auth/callback/google` o `.../microsoft-entra-id`. En local, usar el host local configurado por Auth.js. No guardar secretos en el repositorio. Sin el par ID/secret, el botón del proveedor no se muestra.

La aplicación exige un correo federado verificado. Antes de habilitar el proveedor en producción, confirmar en su configuración que el perfil/claim recibido incluya `email` y `email_verified: true`. El inicio OAuth real requiere credenciales y no puede validarse solo con pruebas locales automatizadas.

## Descubrimiento y revisión de dominios

La sincronización del catálogo principal de SNIES sigue siendo la fuente del catálogo institucional. Como fuente oficial suplementaria para correo se consulta el conjunto de datos del MEN **Directivos de Instituciones de Educación Superior**, disponible en [datos.gov.co](https://www.datos.gov.co/es/Universidad-y-Educaci-n/MEN_DIRECTIVOS_DE_INSTITUCIONES_DE_EDUCACI-N-SUPERIOR/muyy-6yw9). Los registros suplementarios se enlazan por código SNIES; registros sin institución correspondiente se descartan. También se extraen dominios de sitios oficiales del catálogo.

Los dominios se normalizan a su dominio registrable, se excluyen proveedores públicos/genéricos y se conserva el valor original junto a fuente, versión, fecha y huella. La confianza alta requiere evidencia independiente del sitio oficial y correo institucional. Un dominio asociado a más de una IES queda ambiguo. La evidencia por sí sola nunca mueve una asociación ya validada.

La revisión de candidatos por el superadministrador está temporalmente oculta de la navegación de RATIO. La ruta administrativa permanece protegida; cuando se vuelva a habilitar, aprobar asigna el dominio si no existe un binding activo para otra IES, rechazar conserva el motivo y ambas decisiones se auditan. No editar directamente los bindings en SQL.

## Sincronización manual y recuperación

La acción manual crea un trabajo persistente. El proceso worker independiente toma trabajos de la cola, renueva lease/heartbeat y puede recuperar ejecuciones sin heartbeat por más de cinco minutos. En desarrollo, `npm run dev` inicia el worker junto al servidor. En despliegues, ejecutar un proceso continuo con `npm run worker:catalog-sync` y acceso al mismo `DATABASE_URL`.

La ruta programada `/api/internal/catalog-sync` encola ejecuciones automáticas y procesa la bandeja de notificaciones; el worker es responsable de sincronizar. Ambas rutas internas exigen `Authorization: Bearer <CATALOG_SYNC_TOKEN>`. Mantener el token en el gestor de secretos del despliegue, nunca en el navegador.

La descarga, validación, descubrimiento, comparación y aplicación se registran por etapa. Las filas se guardan en staging por ejecución y la aplicación del catálogo ocurre dentro de una transacción. Si falla, la transacción revierte y la versión vigente se conserva; el run queda FAILED con mensaje seguro. Las ausencias en la fuente se registran para revisión y no inactivan automáticamente registros activos.

La barra de progreso se expone solo para ejecuciones manuales a sesiones de superadministrador. Las ejecuciones automáticas no tienen esta interfaz. Si un trabajo queda en cola, revisar que el worker esté activo y que la base de datos sea accesible; al recuperar el worker, este continúa con el run encolado o con lease vencido. No borrar manualmente el run ni el lease mientras exista un worker activo.

## Procedimiento de verificación en entorno de prueba

1. Configurar `DATABASE_URL` de prueba y aplicar migraciones con `npx prisma migrate deploy`; comprobar con `npx prisma migrate status`.
2. Configurar al menos un proveedor OAuth de prueba y sus callbacks; confirmar un ingreso con correo verificado y completar ambas modalidades.
3. Ejecutar `npm run test:unit`, `npm run test:integration` y `npm run test:interface`.
4. Para probar la cola sin proveedor MEN, usar la integración `tests/integration/catalog-sync-worker.test.ts`, que encola con una fuente fixture y valida staging y finalización.
5. Para una revisión de dominio, usar candidatos fixture en la base de prueba, entrar como superadministrador y aprobar/rechazar desde la bandeja; confirmar el evento de auditoría.
6. Confirmar que una cuenta corporativa no puede consultar otra IES por ruta, acción o consulta, y que la cuenta individual conserva selección multi-IES.

Las pruebas de integración requieren una base PostgreSQL disponible. Las credenciales reales OAuth no se incluyen ni se simulan en CI.

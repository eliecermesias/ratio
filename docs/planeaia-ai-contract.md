# Contrato transversal de RATIO AI

## Propósito

PlaneaIA consume este contrato para ejecutar capacidades de IA con el mismo límite institucional que los demás módulos de RATIO. Cada ejecución debe tener una IES activa, una persona autenticada, una finalidad explícita y un alcance académico mínimo.

La versión vigente del contexto es `ratio-ai-context.v1`. Las propuestas se guardan como `ratio-ai-proposal.v1`, siempre en estado `DRAFT` y con `reviewed: false` hasta que exista revisión humana.

## Contexto mínimo

`RatioAiContext` contiene:

- `contractVersion`: `ratio-ai-context.v1`.
- `userId`: identificador positivo de la persona autenticada.
- `institutionId`: IES activa.
- `module`: módulo solicitante (`CURRICIA`, `SYLLABIA`, `PLANEIA`, `GENERAIA`, `EVALIA`, `IMPACTIA`, `GOVERNAIA` o `VITAEIA`).
- `purpose`: finalidad no vacía y trazable.
- `scope`: `institutionId` obligatorio y, según la tarea, `programId`, `courseId`, `academicPeriodId`, `groupId`, `sessionId` o `teachingAssignmentId`.
- `role`: rol autorizado cuando la política de acceso lo requiera.
- `sensitiveDataAllowed`: únicamente puede ser `false`; no habilita el envío de datos sensibles.

El `institutionId` del contexto y el del alcance deben coincidir. Los identificadores opcionales deben ser enteros positivos. La autorización de pertenencia, vigencia y responsabilidad se valida antes de construir el contexto y nuevamente al ejecutar la herramienta.

## Herramientas autorizadas

El registro transversal actual declara únicamente estas capacidades:

| Herramienta | Finalidad | Solo lectura | Alcance mínimo |
|---|---|---:|---|
| `read_syllabia_agenda` | Consultar agenda publicada de SyllabIA | Sí | programa y curso |
| `read_session_context` | Consultar contexto autorizado de una sesión | Sí | sesión |
| `search_materials` | Buscar materiales académicos relacionados | Sí | curso |
| `check_resource_availability` | Consultar disponibilidad de recursos | Sí | sesión |
| `draft_resource_request` | Preparar borrador de solicitud de recursos | No | sesión |
| `draft_document` | Preparar borrador documental | No | IES |

Una herramienta no registrada o cuyo alcance requerido no esté presente se rechaza. Las herramientas de escritura solo producen borradores; no publican planes, reservan recursos ni aprueban solicitudes automáticamente.

## Privacidad y minimización

- No se envían secretos, contraseñas, tokens, claves API, credenciales ni datos de conexión.
- No se envían prompts privados completos ni historial personal que no sea necesario para la finalidad declarada.
- No se mezclan datos de otra IES, programa, grupo o asignación docente.
- El contexto académico se limita a la tarea: por ejemplo, una búsqueda de materiales no necesita incluir credenciales, expedientes de estudiantes ni conversaciones privadas.
- La auditoría conserva actor, IES, módulo, finalidad, herramienta, versión de contrato, proveedor opaco, resultado y fecha; no conserva secretos ni el prompt privado completo.
- Las respuestas generadas son sugerencias editables. La persona docente debe revisar y versionar un plan antes de compartirlo o usarlo operativamente.

## Compatibilidad

Los contratos publicados de SyllabIA se consumen mediante un adaptador versionado. `planeaia-syllabia-definition.v1` permanece disponible para consumidores existentes; PlaneaIA usa `planeaia-syllabia-definition.v2`, que agrega una agenda normalizada con estado `COMPLETE` o `INCOMPLETE` y no inventa filas, temas ni resultados faltantes.

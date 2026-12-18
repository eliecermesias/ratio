# Diseño

## Contexto

Véase `proposal.md` para la motivación. El código actual ya tiene conexiones personales de IA, selección de proveedor y respaldo, autorización por contexto institucional, asignaciones docentes y un contrato `planeaia-syllabia-definition.v1` que solo permite consumir definiciones publicadas. No existen todavía los modelos operativos de grupos, sesiones, ambientes, recursos, solicitudes ni documentos de PlaneaIA.

El diseño debe respetar la separación existente: SyllabIA es dueño del contenido y la agenda académica de alto nivel; PlaneaIA es dueño de sesiones, planes, necesidades operativas y solicitudes; la IA solo produce propuestas; los permisos se resuelven en servidor bajo una IES activa.

## Objetivos / No objetivos

**Objetivos:**

- Crear una capa transversal de herramientas de IA reutilizable por todos los módulos.
- Entregar a PlaneaIA una agenda publicada, versionada y seleccionable de SyllabIA.
- Guardar planes de sesión editables con trazabilidad a temas y resultados de aprendizaje.
- Buscar materiales con fuentes y condiciones de uso visibles.
- Modelar solicitudes de recursos y un flujo de aprobación configurable por alcance.
- Modelar disponibilidad docente y asignación de horarios recurrentes con restricciones y excepciones.
- Mantener dirección como responsable de la operación ordinaria, decanatura como consulta y escalamiento, y vicerrectoría como consulta agregada.
- Generar documentos reproducibles con destinatarios capturados como fotografía histórica.

**No objetivos:**

- Crear agentes autónomos que ejecuten reservas, compras, cambios curriculares o aprobaciones.
- Permitir que la IA edite la definición publicada de SyllabIA o sustituya la revisión docente.
- Importar automáticamente contenidos externos sin revisión de procedencia, licencia o pertinencia.
- Implementar en esta fase calificaciones, asistencia, evaluación automática o analítica de resultados.
- Convertir al decano o vicerrector en operadores de solicitudes diarias.

## Decisiones

### 1. Orquestador común con agentes como capacidades, no como autoridades

Se añadirá un runtime común de RATIO AI con un `RatioAiContext`, un registro de herramientas permitidas y adaptadores de proveedor. Las capacidades se expresarán como agentes especializados —planificación, materiales, recursos y documentos—, pero todos usarán el mismo contexto, autorización, selección de conexión, límites y auditoría.

Cada herramienta debe declarar su entrada, salida, permiso requerido, datos que puede leer y si es solo lectura. El modelo no recibirá acceso directo a Prisma ni a credenciales. La respuesta del agente será una propuesta tipada y no una mutación implícita.

Se descarta implementar varios procesos autónomos que conversen entre sí sin control porque dificultaría el aislamiento multi-IES, la explicación de decisiones y el rollback.

### 2. Contrato de agenda publicado versionado

Se extenderá el contrato de PlaneaIA a `planeaia-syllabia-definition.v2`. El contrato expondrá una lista normalizada de elementos de agenda con identificador estable, posición o semana, título, descripción, resultados, actividades y recursos sugeridos. La versión conservará `definitionId` y versión de SyllabIA.

Mientras el contenido histórico permanezca en JSON, un adaptador leerá la estructura conocida y devolverá una forma canónica. La persistencia de PlaneaIA guardará referencias a `definitionId`, `definitionVersion` y `agendaItemId`, no copiará la fuente editable. Si la agenda no puede normalizarse, la interfaz mostrará el estado incompleto y no inventará temas.

Se descarta que PlaneaIA consulte borradores o que haga una copia editable completa del syllabus, porque rompería la propiedad de SyllabIA y la trazabilidad de versiones.

### 3. Planes de sesión como borradores versionados

Un plan tendrá una sesión o conjunto de sesiones, autor, temas seleccionados, versión de SyllabIA, propuesta generada, edición humana, estado y versiones. La generación crea un borrador; guardar, compartir o publicar son operaciones explícitas y autorizadas.

El plan mantendrá tanto la referencia estructurada a agenda y RA como el contenido pedagógico editable. Así se puede detectar que la fuente cambió sin alterar el plan histórico. Las sugerencias de materiales se guardarán como recomendaciones, no como bibliografía institucional aprobada.

### 4. Búsqueda de materiales mediante proveedores intercambiables

Se definirá un contrato de búsqueda que pueda consultar repositorios institucionales y fuentes externas. Cada resultado deberá devolver identidad, URL o referencia local, tipo, autoría cuando exista, fecha, licencia o estado de verificación, motivo de pertinencia y temas relacionados.

La búsqueda externa se limitará a fuentes configuradas y a un timeout; si una fuente no responde, se conservarán resultados institucionales y se informará la degradación. Se descarta presentar texto generado por el modelo como una fuente o afirmar una licencia no comprobada.

### 5. Solicitudes de recursos separadas de la reserva efectiva

Una solicitud contendrá institución, programa, grupo, sesiones, solicitante, prioridad, fechas, justificación, ítems y estado. Cada ítem distinguirá software, laboratorio, instrumento, equipo o insumo, cantidad y unidad de uso. La disponibilidad se consulta como validación informativa; una futura reserva efectiva deberá ser una operación separada y transaccional.

El flujo será configurable, pero tendrá como base `DRAFT`, `SUBMITTED`, `IN_REVIEW`, `APPROVED`, `APPROVED_WITH_CHANGES` y `REJECTED`. Cada transición conservará actor, motivo y cambios. El director podrá decidir solicitudes ordinarias dentro de su alcance; decanatura verá el tablero y resolverá solo escalaciones; vicerrectoría tendrá consultas agregadas.

### 6. Documentos reproducibles y destinatario capturado

El generador recibirá una solicitud y un `DocumentRecipient` capturado por el usuario. El documento guardará una instantánea de los datos académicos, recursos, estado, destinatario y versión de plantilla usados. Una nueva emisión creará una nueva versión y nunca mutará el documento histórico.

Se descarta enviar automáticamente el documento al destinatario en esta fase. La generación y descarga quedan auditadas; el envío externo requerirá una integración y autorización aparte.

### 7. Autorización y auditoría como límites transversales

Antes de cada lectura o mutación se resolverán IES activa, pertenencia, asignación docente o responsabilidad, alcance y permiso. Las acciones de IA usarán el mismo límite. El cambio de IES o vencimiento de una asignación invalida recursos derivados.

Se auditarán ejecuciones, consultas sensibles, propuestas aceptadas o descartadas, solicitudes, transiciones, documentos y denegaciones con metadatos seguros. No se almacenarán claves, tokens, prompts privados completos ni datos personales innecesarios.

### 8. Disponibilidad docente separada de horarios y reservas

La disponibilidad docente será una entidad propia vinculada a IES, período, persona y zona horaria. Una regla contendrá día de semana, hora inicial, hora final, fecha de inicio, fecha final y estado; las excepciones identificarán fechas concretas y motivo. Se podrán representar franjas disponibles, no disponibles o preferidas, pero la disponibilidad no creará por sí sola una asignación.

El director consultará opciones calculadas a partir de la disponibilidad vigente, duración del grupo, docente asignado, ambiente, modalidad y conflictos. El horario recurrente será otra entidad con vigencia y estado de borrador o publicado; sus ocurrencias se materializarán para que PlaneaIA pueda asociar sesiones y recursos. La reserva efectiva de un ambiente o recurso seguirá siendo una operación separada.

Por defecto, una asignación fuera de disponibilidad será bloqueante. La excepción requerirá una responsabilidad autorizada, motivo, evidencia y auditoría. Se descarta sobrescribir la disponibilidad del docente al asignar un horario, porque impediría explicar el consentimiento y las decisiones posteriores.

### 9. Calendario y edición de programación

La interfaz usará `$calendarios` para representar disponibilidad, horarios y sesiones con vista mensual responsive, recurrencia, excepciones y modal de evento. Las operaciones de programación se ejecutarán en servidor; la modal será extensible para campos del dominio como curso, grupo, modalidad, ambiente y motivo de excepción.

Cuando la interfaz necesite listados densos de franjas, conflictos o solicitudes, usará `$tablegrid-ratio` con edición inline, autosave y responsive. Las decisiones visuales, estados, foco, teclado, contraste y adaptación móvil se validarán con `$ui-ux-pro-max`.

## Riesgos / Compensaciones

- **[La agenda existente tiene formas JSON variables]** → adaptador versionado, validación de elementos y estado incompleto explícito; no inferir temas silenciosamente.
- **[La IA recomienda recursos inexistentes]** → separar sugerencia de disponibilidad, consultar catálogo institucional y exigir confirmación humana.
- **[Confusión entre solicitud aprobada y recurso reservado]** → entidades y estados separados; la aprobación no implica reserva ni compra.
- **[Exposición de información entre IES]** → contexto obligatorio en herramientas, filtros servidor y pruebas negativas con identificadores cruzados.
- **[Material externo con licencia incierta]** → procedencia y estado de verificación visibles, con bloqueo de la etiqueta “aprobado”.
- **[Exceso de permisos para decano o vicerrector]** → modo consulta por defecto, escalamiento explícito y matriz de responsabilidades configurable.
- **[Dependencia de proveedor de IA]** → reutilizar selección y respaldo actuales, contrato de adaptadores y degradación a edición manual.
- **[Documentos con destinatarios desactualizados]** → fotografía por versión, no referencia mutable al contacto actual.
- **[Disponibilidad docente incompleta o desactualizada]** → exigir período y vigencia, mostrar fecha de última actualización y permitir excepciones auditadas sin modificar el registro original.
- **[Conflictos por recurrencia o cambios posteriores]** → materializar ocurrencias, validar el rango completo y señalar las sesiones afectadas antes de publicar.

## Plan de migración

1. Añadir contratos y tipos de contexto/herramientas sin activar mutaciones.
2. Implementar el contrato v2 y un adaptador de agenda publicada con fixtures de SyllabIA.
3. Crear modelos de disponibilidad, horarios recurrentes, excepciones y ocurrencias materializadas.
4. Crear modelos de planes, materiales, recursos, solicitudes, revisiones y documentos mediante migraciones aditivas.
5. Publicar captura de disponibilidad docente y consulta de franjas candidatas para dirección.
6. Publicar primero consulta de agenda, selección de temas y borradores de plan para docentes.
7. Activar búsqueda de materiales y registrar recomendaciones sin marcar aprobación institucional.
8. Activar programación, validación de conflictos y publicación de horarios con consulta para decanatura y vicerrectoría.
9. Activar solicitudes de recursos y aprobación ordinaria de dirección.
10. Habilitar generación documental y validar plantillas con una IES piloto.
11. Activar proveedores y herramientas de IA gradualmente, conservando edición manual si no hay conexión disponible.

Para rollback se desactivan las herramientas de IA y las transiciones de solicitudes nuevas; se conservan planes, solicitudes y documentos existentes en modo consulta. No se eliminan definiciones SyllabIA, asignaciones, secretos ni registros de auditoría.

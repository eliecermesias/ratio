# Tareas

## 1. Contratos y runtime transversal de RATIO AI

- [x] 1.1 Definir `RatioAiContext`, tipos de propuesta y contrato de herramientas autorizadas, y verificar con pruebas unitarias que el contexto exige IES activa y alcance mínimo.
- [x] 1.2 Implementar el orquestador transversal sobre la selección de proveedor y respaldo existentes, y verificar que una ejecución exitosa y un fallback técnico registren auditoría segura.
- [x] 1.3 Añadir registro de capacidades para planificación, materiales, recursos y documentos, y verificar que una herramienta no declarada o fuera de permiso sea rechazada.
- [x] 1.4 Extender el contrato de SyllabIA a `planeaia-syllabia-definition.v2` con agenda normalizada y mantener compatibilidad explícita con definiciones publicadas anteriores; verificar fixtures de agenda completa, incompleta y no publicada.
- [x] 1.5 Documentar el contrato transversal, los límites de contexto y la política de no envío de secretos o prompts privados, y verificar que la documentación coincida con los tipos públicos.

## 2. Persistencia y trazabilidad de PlaneaIA

- [x] 2.1 Crear migración Prisma para agenda normalizada o referencias de agenda, planes de sesión versionados y selección de temas, verificando índices por institución, curso, grupo y período.
- [x] 2.2 Crear migración Prisma para sugerencias de materiales con fuente, licencia/procedencia, estado de verificación y relación con temas, verificando aislamiento por IES.
- [x] 2.3 Crear migración Prisma para recursos, ítems de solicitud, solicitudes, revisiones y estados, verificando que una solicitud no mezcle institución, programa o sesión.
- [x] 2.4 Crear migración Prisma para destinatarios capturados y documentos generados versionados, verificando que una nueva emisión no modifique la fotografía histórica anterior.
- [x] 2.5 Añadir repositorios y servicios de lectura/mutación con transacciones y eventos de auditoría; verificar pruebas de consistencia, concurrencia de transición y rollback ante error.

## 3. Disponibilidad y programación académica

- [x] 3.1 Crear migración Prisma para disponibilidad docente, reglas recurrentes, excepciones, horarios, ocurrencias materializadas y estados de publicación; verificar índices por IES, período, docente y rango temporal.
- [x] 3.2 Implementar servicios para crear, editar y eliminar disponibilidad propia por período, verificando autorización, zona horaria, franjas válidas y auditoría.
- [x] 3.3 Implementar recurrencia semanal, fecha inicial/final y excepciones por fecha; verificar previsualización de ocurrencias, exclusiones y festivos.
- [x] 3.4 Implementar consulta de franjas candidatas para dirección considerando disponibilidad docente, duración, modalidad, ambiente y conflictos; verificar que no se sugieran franjas incompatibles.
- [x] 3.5 Implementar asignación y publicación de horarios recurrentes por director, verificando docente, grupo, ambiente, período, conflictos y materialización de sesiones.
- [x] 3.6 Implementar excepciones fuera de disponibilidad con motivo, evidencia, responsable autorizado y auditoría; verificar que la disponibilidad original permanezca intacta.
- [x] 3.7 Implementar vista docente de disponibilidad y calendario de sesiones con `$calendarios`, modal de evento extensible y recurrencia; verificar teclado, móvil, `locale="es"`, foco y estados de guardado.
- [x] 3.8 Implementar vista de programación para dirección y consultas de decanatura/vicerrectoría; si se usan listados densos de franjas o conflictos, aplicar `$tablegrid-ratio` y verificar que no exista mutación en modo consulta.

## 4. Asistencia docente basada en SyllabIA

- [x] 4.1 Implementar la consulta autorizada de agenda publicada para grupos docentes vigentes, verificando denegación para asignaciones vencidas, grupos ajenos y definiciones no publicadas.
- [x] 4.2 Implementar selección de uno o varios temas para una o varias sesiones y persistir definición, versión y `agendaItemId`; verificar que un tema externo a la agenda no se guarde como referencia oficial.
- [x] 4.3 Implementar la herramienta de generación de plan de sesión con salida estructurada y editable; verificar duración, resultados, actividades, ambiente y recursos como restricciones visibles.
- [x] 4.4 Implementar guardado, edición, versionamiento y revisión humana del plan; verificar que una propuesta no revisada no pueda compartirse ni publicarse.
- [x] 4.5 Implementar búsqueda de materiales institucionales y externas configuradas, con timeout, procedencia y estado de verificación; verificar que una fuente no verificable no sea marcada como aprobada.
- [x] 4.6 Añadir pruebas de minimización de contexto y auditoría para las ejecuciones de planificación y materiales, verificando ausencia de secretos, credenciales y datos de otra IES.

## 5. Solicitudes y gobierno de recursos académicos

- [x] 5.1 Implementar catálogo y consulta de disponibilidad de ambientes, software, instrumentos, equipos e insumos como validación informativa separada de la reserva efectiva; verificar conflictos, mantenimiento y cantidades insuficientes.
- [x] 5.2 Implementar creación y edición de borradores de solicitud desde sesiones y actividades, verificando validación de categoría, cantidad, unidad, fechas y justificación.
- [x] 5.3 Implementar transiciones `DRAFT`, `SUBMITTED`, `IN_REVIEW`, `APPROVED`, `APPROVED_WITH_CHANGES` y `REJECTED` con motivo y actor; verificar que cada transición inválida sea rechazada.
- [x] 5.4 Integrar autorización por responsabilidad y alcance para que dirección apruebe solicitudes ordinarias de su programa; verificar denegación entre IES, programas y facultades.
- [x] 5.5 Implementar tablero de consulta y escalamiento de decanatura, verificando que el decano vea su facultad sin controles de aprobación o rechazo.
- [x] 5.6 Implementar tablero agregado de vicerrectoría en modo estrictamente lectura, verificando que no pueda editar, aprobar, rechazar ni reservar recursos.
- [x] 5.7 Auditar creación, envío, consulta sensible, revisión, decisión, escalamiento y cambio de contexto; verificar que los eventos no incluyan secretos ni prompts privados.

## 6. Generación documental

- [x] 6.1 Implementar formulario de destinatario con etiquetas visibles, campos requeridos, validación inline y soporte de teclado; verificar errores asociados al campo y targets táctiles accesibles.
- [x] 6.2 Implementar generación de documento con contexto académico, temas, sesiones, recursos, justificación, estado, responsables y destinatario; verificar contenido reproducible a partir de una versión de solicitud.
- [x] 6.3 Implementar versionamiento de documentos y descarga auditada, verificando que cambiar destinatario o estado genere una nueva versión sin sobrescribir la anterior.
- [x] 6.4 Documentar plantilla y formato de salida, y verificar con un fixture que el documento se genera incluso cuando una fuente externa de materiales está indisponible.

## 7. Interfaz y experiencia transversal

- [x] 7.1 Diseñar y aplicar la experiencia PlaneaIA con criterios de `ui-ux-pro-max`: móvil primero, navegación profunda, jerarquía de encabezados, contraste AA, foco visible, controles de al menos 44px y estados de carga/error; verificar con revisión manual y pruebas de interfaz.
- [x] 7.2 Implementar selector de grupo, sesión, semana y temas de agenda con alternativa de teclado y estado vacío comprensible; verificar que la selección sea operable sin depender de hover o color.
- [x] 7.3 Implementar panel de propuesta de IA editable con diferenciación clara entre fuente SyllabIA, sugerencia de IA y edición docente; verificar revisión, cancelación, guardado y mensajes accesibles.
- [x] 7.4 Implementar búsqueda y selección de materiales con fuente, licencia/procedencia y estado de verificación; verificar responsive sin scroll horizontal y enlaces accesibles.
- [x] 7.5 Implementar solicitud de recursos y seguimiento de estados para docente y dirección; verificar feedback de envío, errores junto al campo, estados de solo lectura y recuperación ante timeout.
- [x] 7.6 Implementar tableros de decanatura y vicerrectoría con filtros, tablas accesibles y modo lectura; verificar que no aparezcan controles de mutación donde el permiso no existe.

## 8. Integración y verificación

- [ ] 8.1 Añadir pruebas de integración del flujo completo disponibilidad → asignación de horario → publicación → agenda publicada → selección de temas → propuesta → revisión → solicitud de recursos → decisión → documento.
- [ ] 8.2 Añadir pruebas negativas multi-IES y de vigencia de asignaciones para páginas, Server Actions, APIs, búsquedas, IA, descargas y documentos.
- [x] 8.3 Añadir pruebas de accesibilidad y responsive para las rutas nuevas, verificando teclado, lector de pantalla, contraste, reduced motion y viewport móvil.
- [ ] 8.4 Ejecutar `npm run lint`, `npx tsc --noEmit` y la suite de pruebas del proyecto; verificar que las migraciones Prisma se puedan aplicar y revertir en entorno de prueba.
- [x] 8.5 Actualizar documentación de arquitectura, contratos y operación de roles; verificar que la guía refleje que el docente registra disponibilidad, dirección programa, decanatura escala y vicerrectoría consulta.

## Workflow follow-up

- Revisar la propuesta y confirmar los permisos institucionales configurables antes de iniciar implementación.
- Aplicar el cambio mediante el workflow de OpenSpec correspondiente.
- Validar y archivar el cambio cuando las pruebas y la revisión institucional estén completas.

# RATIO-PLAN-001: PlaneaIA

**Proyecto:** RATIO · Academic Intelligence Platform  
**Documento:** Filosofía, alcance funcional y arquitectura conceptual de PlaneaIA  
**Versión:** 1.0  
**Estado:** Propuesta de diseño para validación  
**Tecnologías:** Next.js, React, Tailwind CSS y PostgreSQL  
**Documentos relacionados:** RATIO-SAD-001, RATIO-SAD-002, RATIO-SEC-001, RATIO-PRIV-001 y especificación de SyllabIA.

## 1. Filosofía

> **PlaneaIA transforma el currículo y el programa analítico aprobados en una programación académica viable y en sesiones de aprendizaje ejecutables, con docentes, grupos, horarios, ambientes y recursos adecuados.**

PlaneaIA es el sistema de **programación académica, gestión de ambientes y recursos, planificación pedagógica y seguimiento de sesiones** de RATIO. No es únicamente un calendario para docentes: sirve a directores de programa, decanos y vicerrectores para organizar y supervisar las condiciones de enseñanza.

Su principio rector es: **planear lo que debe enseñarse, asignar los medios para hacerlo y verificar lo que efectivamente ocurrió**.

## 2. Objetivo general

Coordinar, dentro de cada institución autorizada, la oferta de grupos, asignaciones docentes, horarios, espacios físicos, recursos de laboratorio y software necesarios para ejecutar los planes de curso de SyllabIA, de modo que los docentes puedan preparar y registrar sesiones, y los responsables académicos puedan identificar restricciones, tomar decisiones y mejorar el uso de sus recursos.

### 2.1 Objetivos específicos

1. Programar grupos de cursos vigentes para cada periodo académico.
2. Admitir múltiples grupos por curso y múltiples docentes por grupo.
3. Controlar conflictos de docentes, espacios, equipos compartidos y licencias limitadas.
4. Validar capacidad, accesibilidad, condiciones y equipamiento de los ambientes.
5. Vincular sesiones calendarizadas con el programa analítico vigente de SyllabIA.
6. Permitir al docente planificar, ejecutar y documentar sesiones dentro de sus grupos.
7. Apoyar con RATIO AI la preparación y replanificación sin aprobar cambios automáticamente.
8. Proveer información operativa y analítica a dirección de programa, decanatura y vicerrectoría.
9. Mantener segregación por institución, responsabilidad y ámbito académico.

## 3. Articulación con el ecosistema

| Componente | Fuente o responsabilidad | Relación con PlaneaIA |
|---|---|---|
| Configuración institucional | IES activa, sedes, calendario y parámetros | Proporciona el contexto de operación. |
| CurricIA | Cursos, competencias, resultados de aprendizaje y versiones curriculares | Define qué cursos se pueden ofertar y sus referencias oficiales. |
| SyllabIA | Programa analítico, agenda macro, estrategias y recursos requeridos | Define la planificación pedagógica de referencia por curso. |
| PlaneaIA | Grupos, profesores, horarios, espacios, reservas y sesiones | Adapta la agenda macro a fechas y condiciones reales. |
| GeneraIA / RATIO AI | Propuestas y materiales pedagógicos | Asiste al docente sin alterar documentos oficiales. |
| EvalIA | Instrumentos, evidencias y calificaciones | Recibe referencias a actividades evaluables planificadas. |
| ImpactIA | Indicadores y análisis | Contrasta programación, seguimiento y uso de recursos. |
| GovernIA | Políticas, flujos y auditoría institucional | Gestiona reglas de aprobación, excepciones y evidencias. |

**Fronteras:** CurricIA no agenda sesiones. SyllabIA no reserva aulas. PlaneaIA no cambia resultados de aprendizaje ni aprueba por sí mismo el currículo oficial. EvalIA mantiene la responsabilidad sobre las calificaciones.

## 4. Conceptos de dominio

- **Curso:** unidad curricular oficial definida en CurricIA (por ejemplo, Bases de Datos).
- **Oferta académica:** publicación de un curso para una IES, periodo y ámbito autorizado.
- **Grupo académico:** sección específica de una oferta; un mismo curso puede tener varios grupos.
- **Asignación docente:** vínculo entre persona y grupo con vigencia y función (titular, codocente, laboratorio, etc.).
- **Horario recurrente:** patrón de día/hora que sirve para generar sesiones concretas.
- **Sesión programada:** clase con fecha, duración, estudiantes previstos, ambiente y recursos.
- **Plan de sesión:** propuesta pedagógica, actividades, tiempos y materiales del docente.
- **Ejecución:** constancia de realización, novedades, avance y evidencias.
- **Ambiente académico:** aula, laboratorio, sala especializada, auditorio o ambiente virtual.
- **Recurso académico:** bien, equipo, insumo, software o capacidad digital requerida para una actividad.

### 4.1 Curso y grupo no son equivalentes

Ejemplo ilustrativo:

| Curso | Grupo | Docentes | Cupo previsto | Espacio |
|---|---|---|---|---|
| Bases de Datos | BD-A | Docente A | 30 | Aula 301 |
| Bases de Datos | BD-B | Docentes B y C | 24 | Laboratorio 2 |
| Bases de Datos | BD-C | Docente D | 35 | Aula 204 |

Los tres grupos comparten el curso curricular; cada uno tiene horarios, asignaciones y planificación de sesiones propias. La codocencia se modela explícitamente y no exige duplicar el curso.

## 5. Subcomponentes funcionales

### 5.1 Oferta académica

- Consultar cursos vigentes de CurricIA.
- Crear ofertas por periodo y programa.
- Crear, modificar y cerrar grupos con trazabilidad.
- Asignar uno o varios docentes autorizados.
- Definir cupos y modalidad; controlar su coherencia con el espacio asignado.
- Asociar a cada grupo la **versión concreta de SyllabIA** aplicable.

### 5.2 Programación académica

- Construir calendarios institucionales, con festivos y días sin actividad.
- Establecer patrones semanales y materializarlos en sesiones con fecha.
- Asignar horarios, salones o ambientes virtuales.
- Resolver conflictos de salón y profesor; registrar excepciones autorizadas.
- Administrar cancelaciones, cambios, reposiciones y sesiones extraordinarias.
- Publicar la programación y notificar novedades.

### 5.3 Ambientes físicos y virtuales

Cada ambiente tendrá como mínimo: institución, sede, edificio, código, tipo, capacidad autorizada, accesibilidad, equipamiento fijo, estado, disponibilidad y restricciones.

Tipos sugeridos: aula convencional, laboratorio de informática, laboratorio especializado, aula híbrida, auditorio, taller, sala de simulación y ambiente virtual.

La asignación deberá comprobar disponibilidad, capacidad, compatibilidad de modalidad, condiciones de uso y mantenimiento.

### 5.4 Gestión de recursos

**Categorías funcionales:**

| Categoría | Ejemplos | Control clave |
|---|---|---|
| Equipamiento permanente | Computadores o proyector instalados | Asociación al ambiente y estado. |
| Equipamiento individual prestable | Microscopio, cámara, router | Identificador de inventario, reserva y devolución. |
| Equipamiento por cantidad | Kits de robótica, sensores | Existencias disponibles por franja horaria. |
| Insumos consumibles | Material de laboratorio | Existencias y consumo previsto. |
| Software | MATLAB, SPSS, simuladores | Instalación, compatibilidad y alcance de licencias. |
| Recursos virtuales | Máquinas virtuales, plataformas remotas | Capacidad simultánea y disponibilidad. |

Se diferenciarán los **recursos fijos del ambiente** de los **recursos que se solicitan o reservan**. Evitar reservar individualmente lo que forma parte permanente del equipamiento, sin dejar de verificar su mantenimiento y suficiencia.

Para software se registrarán, según aplique, proveedor, versión, sistema operativo compatible, ambientes instalados, número de puestos o usuarios concurrentes, vigencia, responsable técnico y condiciones de uso. La disponibilidad técnica no implica autorización legal de uso de la licencia.

### 5.5 Planificación y ejecución pedagógica

- Mostrar al docente únicamente los grupos donde tiene asignación vigente para la IES activa.
- Generar agenda concreta a partir de SyllabIA y del calendario real del grupo.
- Asociar tema, resultado de aprendizaje, estrategia, actividad y recurso a cada sesión.
- Permitir borradores privados y propuestas compartidas según flujo institucional.
- Registrar realización, cancelación, avance, novedades y evidencias.
- Identificar actividades pendientes y proponer reprogramaciones para revisión humana.

## 6. Responsabilidades por perfil

### 6.1 Docente: ejecutar y documentar la enseñanza

- Consultar agenda, aulas, grupos y recursos asignados.
- Elaborar y revisar planes de sesión.
- Solicitar recursos adicionales o cambios de espacio.
- Registrar lo realizado, las evidencias y las incidencias.
- Utilizar RATIO AI para propuestas pedagógicas.
- **No** alterar unilateralmente reservas oficiales, cupos, planes curriculares ni asignaciones del programa.

### 6.2 Director de programa: organizar la oferta

- Crear grupos y asignaciones docentes dentro de los programas autorizados.
- Coordinar horarios, salones, laboratorios y recursos reservables.
- Identificar conflictos de oferta, disponibilidad y carga docente.
- Publicar o remitir programación según el flujo vigente.
- Supervisar el avance y tramitar excepciones dentro de su alcance.

### 6.3 Decano: gestionar la capacidad de la facultad

- Analizar demanda y ocupación de espacios y laboratorios.
- Equilibrar necesidades entre programas.
- Detectar déficit de equipamiento, infraestructura y personal.
- Priorizar solicitudes y proponer inversiones o mantenimiento.
- Supervisar cumplimiento y resolver escalaciones conforme a sus competencias.

### 6.4 Vicerrector académico: orientar la gestión institucional

- Establecer políticas generales de programación y uso de recursos académicos.
- Analizar utilización y restricciones entre facultades.
- Evaluar tendencias de capacidad, cumplimiento y demanda.
- Priorizar decisiones y asignar seguimiento a planes de mejora autorizados.

**Nota:** las capacidades de aprobación dependen de las delegaciones reales de cada institución y no se conceden automáticamente por el nombre del cargo.

## 7. Flujos de trabajo

### 7.1 Configuración y publicación de programación

1. Configuración institucional mantiene sedes, periodos, calendario, espacios y catálogos.
2. CurricIA proporciona los cursos oficialmente vigentes.
3. SyllabIA aporta el programa analítico y su versión aplicable.
4. El director crea las ofertas y sus grupos.
5. Vincula docentes, cupos y horarios.
6. Selecciona ambientes y recursos reservables compatibles.
7. PlaneaIA valida conflictos de horario, capacidad, mantenimiento y licencias.
8. Se subsanan inconsistencias o se tramitan excepciones.
9. Se publica la programación según la responsabilidad autorizada.
10. Se generan sesiones concretas y notificaciones a docentes.

### 7.2 Planificación de una sesión

1. El docente entra en su IES y responsabilidad activas.
2. Selecciona uno de sus grupos y una sesión del calendario.
3. PlaneaIA muestra fechas, duración, aula, recursos y agenda SyllabIA.
4. El docente define actividades, tiempos, evaluación formativa y necesidades adicionales.
5. Opcionalmente, RATIO AI sugiere una planificación.
6. El docente corrige, revisa y guarda su versión.
7. Las solicitudes de recursos o cambios se envían al flujo correspondiente.
8. Tras la clase se registra ejecución, novedades y avance.

### 7.3 Reprogramación

1. Se registra la causa (festivo, ausencia, mantenimiento u otra).
2. Se identifican las sesiones y recursos afectados.
3. Se consulta disponibilidad y sesiones restantes.
4. RATIO AI puede proponer redistribución de contenidos y tiempos.
5. PlaneaIA verifica restricciones operativas.
6. La persona competente aprueba el cambio, si corresponde.
7. Se actualizan las reservas y se notifica a las personas afectadas.
8. Se conserva el historial de la decisión.

## 8. Reglas de negocio

| Código | Regla |
|---|---|
| PLAN-01 | Toda operación de negocio requiere IES activa autorizada. |
| PLAN-02 | Oferta y grupo pertenecen a una IES y periodo específicos. |
| PLAN-03 | Solo se ofertan cursos y versiones curriculares autorizadas. |
| PLAN-04 | Un curso puede tener varios grupos y un grupo varios docentes. |
| PLAN-05 | Ningún docente puede figurar en dos sesiones incompatibles simultáneas dentro de la IES; las asignaciones multi-IES requieren además control de agenda solo con datos autorizados. |
| PLAN-06 | Un espacio no admite reservas simultáneas incompatibles. |
| PLAN-07 | No se supera la capacidad autorizada ni se ignoran restricciones de seguridad/accesibilidad. |
| PLAN-08 | Recursos individuales o por cantidad no pueden sobrereservarse. |
| PLAN-09 | Recursos en mantenimiento o fuera de servicio no pueden reservarse. |
| PLAN-10 | El software requerido debe tener disponibilidad técnica y condiciones de licencia compatibles. |
| PLAN-11 | Solo docentes asignados al grupo pueden crear planes de sesión para ese grupo. |
| PLAN-12 | Una sesión referencia la versión concreta de SyllabIA bajo la que se planifica. |
| PLAN-13 | PlaneaIA no modifica elementos curriculares oficiales de CurricIA. |
| PLAN-14 | IA solo propone: no publica, aprueba ni adjudica recursos automáticamente. |
| PLAN-15 | Cambios y excepciones relevantes tienen autor, fecha, motivo y evidencia. |
| PLAN-16 | Una persona con responsabilidades en varias IES trabaja con un solo contexto institucional activo; no hay consultas cruzadas de información. |
| PLAN-17 | Los borradores privados no son visibles a otros usuarios por defecto. |

## 9. Modelo de datos conceptual (PostgreSQL)

| Entidad | Contenido clave |
|---|---|
| AcademicPeriod | IES, código, inicio, fin y estado. |
| AcademicCalendarEvent | IES, tipo de evento, fechas y alcance. |
| Campus / Building | IES, sede, edificio y ubicación. |
| AcademicSpace | IES, código, tipo, capacidad, estado, restricciones. |
| ResourceCategory / Resource | IES, categoría, nombre y modalidad de gestión. |
| ResourceUnit | Recurso individual, inventario y estado. |
| SpaceResource | Recurso fijo, ambiente y cantidad disponible. |
| SoftwareLicense | Software, puestos/concurrencia, vigencia y condiciones. |
| MaintenancePeriod | Recurso o ambiente, inicio, fin, estado. |
| CourseOffering | IES, periodo, programa, curso CurricIA. |
| CourseGroup | Oferta, código de grupo, cupo, modalidad, versión SyllabIA. |
| TeachingAssignment | Grupo, persona, responsabilidad, vigencia. |
| ClassSchedule | Grupo, patrón de horario, duración, ambiente. |
| ScheduledSession | Grupo, fecha, franja, ambiente, estado. |
| SpaceReservation | Sesión, ambiente, franja, estado. |
| ResourceRequirement | Sesión/actividad, recurso, cantidad o capacidad. |
| ResourceReservation | Sesión, recurso, franja, cantidad, estado. |
| SessionPlan | Sesión, autor, objetivos, actividades, estado, versión. |
| SessionExecution | Sesión, ejecución real, incidencias y evidencias. |
| ScheduleException | Cambio solicitado, motivo, resolución y aprobador. |

**Convenciones de diseño:**

- En entidades institucionales, almacenar `institution_id` y verificar consistencia entre relaciones.
- En borradores personales, utilizar `owner_user_id` y aplicar autorización por propietario; al compartirlos, utilizar asignaciones explícitas.
- La relación docente-grupo es una tabla propia, no una columna de docente único en el grupo.
- Separa patrones recurrentes de sesiones materializadas y de las reservas efectivas.
- Utiliza transacciones para confirmar simultáneamente sesión y reservas; ante conflicto, revertir toda la operación.
- En PostgreSQL pueden evaluarse restricciones de exclusión para evitar solapamientos de reservas de un mismo salón o equipo individual. Para recursos por cantidad y licencias concurrentes es necesaria una validación transaccional de capacidad.
- Índices sugeridos: `(institution_id, academic_period_id)`, `(institution_id, space_id, starts_at)`, `(group_id, starts_at)` y `(teacher_id, starts_at)` según cargas de consulta.

## 10. Arquitectura de aplicación

**Frontend (Next.js + React + Tailwind CSS):**

- Vista de director: oferta, grupos, calendario, disponibilidad, conflictos y reservas.
- Vista de docente: mi agenda, mis grupos, plan de sesión, recursos solicitados y ejecución.
- Vista de decano: capacidad, uso de ambientes, demanda, brechas y solicitudes.
- Vista de vicerrectoría: indicadores, restricciones estructurales y seguimiento de acciones.

**Servidor (Next.js):**

- Servicios de oferta y asignación docente.
- Servicio de programación y detección de conflictos.
- Servicio de ambientes y reservas.
- Servicio de planificación y ejecución pedagógica.
- Servicio de integración lectora con CurricIA/SyllabIA.
- Servicio transversal de seguridad/contexto institucional y auditoría.
- Integración con RATIO AI, sin acceso irrestricto del modelo a PostgreSQL.

**Base de datos (PostgreSQL):**

- Integridad referencial y aislamiento institucional.
- Confirmación transaccional de reservas.
- Índices para búsquedas de disponibilidad por intervalo.
- Registro de cambios y versiones en operaciones relevantes.

## 11. Asistente RATIO AI

RATIO AI recibe únicamente datos previamente autorizados: institución activa, grupo asignado, sesión, duración, agenda SyllabIA, resultados de aprendizaje y recursos relevantes. Propuestas de uso:

1. Construir un plan de sesión con tiempos compatibles con la duración real.
2. Detectar necesidades de equipamiento o software a partir de una actividad sugerida.
3. Recomendar adaptaciones si el aula no permite la metodología prevista.
4. Proponer alternativas ante cancelaciones y pérdida de sesiones.
5. Señalar brechas entre agenda SyllabIA y avance documentado.

Las respuestas deben ser revisables y editables. La IA **no** obtiene permisos propios, no aprueba compras o cambios, no reserva espacios directamente y no mezcla instituciones.

## 12. Indicadores para la gestión

| Nivel | Indicadores propuestos |
|---|---|
| Docente | Sesiones próximas, planificadas, ejecutadas y pendientes; avance del grupo frente a SyllabIA. |
| Director | Grupos con programación completa, conflictos, cobertura de docentes, sesiones reprogramadas. |
| Decano | Ocupación por ambiente, demanda no cubierta, indisponibilidad de laboratorios, necesidad de licencias/equipos. |
| Vicerrector | Utilización institucional, capacidad académica, cumplimiento agregado y tendencias de restricciones entre facultades. |

Los indicadores requieren definiciones versionadas, fuentes explícitas y filtros por ámbito autorizado; no se deben usar cifras derivadas de datos de otras instituciones.

## 13. Seguridad, privacidad y auditoría

1. Validar en servidor identidad, IES activa, responsabilidad y ámbito de cada recurso.
2. Exponer solo la información necesaria para la tarea; no consultar automáticamente datos de otra IES aunque el mismo docente esté vinculado a varias.
3. Aislar conversaciones y borradores personales de otros usuarios.
4. Registrar asignaciones, aprobaciones, reservas, cancelaciones, cambios de aula, incidencias y modificaciones de sesión.
5. No incluir secretos, información estudiantil innecesaria ni documentos privados en prompts externos.
6. Configurar estados y vigencias para las asignaciones; revocar acceso cuando finalice la vinculación.
7. Diseñar autorizaciones por responsabilidad **y alcance**, no solo por nombres de cargo.

## 14. Alcance inicial y evolución

**Primera entrega funcional (sin IA):** inventario básico de espacios, grupos, asignaciones docentes, horarios, calendario, validación de capacidad y conflictos, sesiones generadas y agenda del docente.

**Segunda entrega:** recursos reservables, mantenimiento, licencias/capacidad de software, solicitudes, incidencias y reprogramación.

**Tercera entrega:** planificador de sesiones conectado con SyllabIA, ejecución registrada e indicadores por responsabilidad.

**Cuarta entrega:** asistente RATIO AI integrado con contexto institucional y revisión humana.

Esta secuencia orienta el desarrollo y no constituye un compromiso de fechas.

## 15. Criterios de aceptación iniciales

- Un director autorizado puede crear dos grupos de un mismo curso y asignar diferentes docentes.
- Un grupo admite codocencia sin duplicar el curso o el programa analítico.
- La aplicación rechaza una reserva simultánea incompatible de salón.
- La aplicación advierte o bloquea un salón con capacidad inferior al cupo previsto según política.
- Un docente ve únicamente las sesiones de sus grupos autorizados en la institución activa.
- Una sesión muestra su vínculo con la versión aplicable de SyllabIA.
- Cambiar de institución no expone horarios, grupos, recursos, borradores o reservas de otra IES.
- Se registra el motivo y la identidad responsable de cada reprogramación formal.

## 16. Declaración final

**PlaneaIA no es un calendario ni un simple editor de planes de clase.** Es el componente de RATIO que coordina la **capacidad académica institucional** (grupos, personas, espacios, laboratorios y tecnología) con la **ejecución pedagógica** (sesiones, actividades, recursos y evidencias). La programación y las restricciones operativas se validan mediante reglas de negocio; la IA apoya el diseño y la mejora, pero la responsabilidad de decidir y autorizar sigue siendo humana e institucional.

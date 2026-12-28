# Propuesta

## Por qué

PlaneaIA necesita convertir la agenda publicada de SyllabIA en planes de sesión utilizables, sin obligar al docente a reconstruir temas, actividades y recursos en documentos separados. También necesita conectar la planeación pedagógica con la disponibilidad institucional de laboratorios, software e instrumentos, manteniendo la decisión humana, el aislamiento por IES y la trazabilidad.

La capacidad debe ser transversal a RATIO para que CurricIA, SyllabIA, EvalIA e ImpactIA puedan reutilizar el mismo contexto, selección de proveedor, auditoría y políticas de IA. RATIO ya cuenta con contratos publicados de SyllabIA, asignaciones docentes, contexto institucional y conexiones personales a proveedores de IA, pero aún no tiene el flujo operativo de PlaneaIA.

## Qué cambia

- Crear un orquestador transversal `RATIO AI` con herramientas autorizadas, contexto mínimo y agentes especializados para planeación, búsqueda de materiales, recursos y generación documental.
- Exponer una versión consumible de la agenda publicada de SyllabIA, con temas, semanas, resultados de aprendizaje, actividades y recursos sugeridos.
- Permitir que el docente seleccione uno o varios temas para una sesión o conjunto de sesiones y reciba un borrador editable de plan de clase.
- Permitir búsqueda asistida de materiales institucionales y externos, conservando fuente, licencia o procedencia, relación con el tema y motivo de recomendación.
- Permitir detectar, justificar y solicitar software, laboratorios, instrumentos, equipos e insumos necesarios para una sesión.
- Permitir que el docente registre su disponibilidad horaria por IES y período académico, incluyendo reglas recurrentes y excepciones.
- Permitir que el director consulte franjas compatibles y asigne horarios recurrentes de cursos y grupos respetando disponibilidad, ambientes y conflictos.
- Publicar horarios mediante una acción explícita, materializar sus sesiones y conservar versiones, excepciones y auditoría.
- Crear un flujo de solicitudes de recursos con borrador, envío, revisión, aprobación, aprobación con cambios y rechazo.
- Permitir al director de programa aprobar solicitudes ordinarias dentro de su alcance.
- Mantener al decano principalmente en consulta, con intervención únicamente para solicitudes extraordinarias o escaladas según política institucional.
- Mantener a la vicerrectoría en consulta institucional agregada, sin aprobar solicitudes operativas.
- Generar documentos de solicitud con destinatario ingresado por el usuario y conservar una fotografía del destinatario y del estado de aprobación.
- Auditar consultas sensibles, propuestas de IA, revisiones, aprobaciones, rechazos, documentos y cambios de contexto.
- Mantener fuera de alcance la aprobación automática de sesiones, reservas, compras, cambios curriculares o modificaciones de la agenda oficial de SyllabIA.

## Capacidades

### Nuevas capacidades

- `planeaia-ai-assistance`: Agenda publicada de SyllabIA, selección de temas, planificación asistida de sesiones, búsqueda trazable de materiales y orquestación transversal de RATIO AI.
- `academic-resource-requests`: Detección, solicitud, revisión, aprobación y generación documental de necesidades de ambientes, software, instrumentos, equipos e insumos académicos.

### Nuevas capacidades adicionales

- `academic-scheduling`: Disponibilidad docente, horarios recurrentes de cursos y grupos, restricciones, excepciones, publicación y consulta por alcance.

### Capacidades modificadas

Ninguna. Las conexiones personales de IA y los contratos actuales de SyllabIA se consumirán y extenderán mediante versiones compatibles; los cambios de comportamiento se especificarán en las nuevas capacidades.

## Impacto

- Persistencia: agenda normalizada de SyllabIA, planes de sesión versionados, disponibilidad docente, reglas recurrentes, horarios, excepciones, sugerencias de materiales, recursos, solicitudes, revisiones y documentos generados.
- Servicios: runtime transversal de IA, adaptadores de proveedores, herramientas autorizadas, búsqueda con fuentes y generación de documentos.
- Seguridad: autorización por contexto, asignación docente y responsabilidad; aislamiento multi-IES; secretos fuera de prompts y cliente; auditoría de decisiones.
- Interfaz: calendario y disponibilidad para docentes; programación y asignación para dirección; consulta y escalamiento para decanatura y vicerrectoría; formularios y estados de solicitudes.
- Integraciones: proveedores personales de IA ya soportados y futuras fuentes institucionales o externas de materiales.
- Pruebas: contrato de agenda publicada, selección de temas, propuestas editables, disponibilidad recurrente, conflictos de horario, publicación, denegación fuera de alcance, solicitudes por recurso, aprobación jerárquica, documentos con destinatario y separación entre IES.

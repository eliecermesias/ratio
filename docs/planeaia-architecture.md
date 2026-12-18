# PlaneaIA: arquitectura y operación

## Flujo transversal

1. El docente registra disponibilidad recurrente por período, con zona horaria, rango de fechas y excepciones.
2. Dirección de programa consulta franjas compatibles y asigna/publica sesiones.
3. PlaneaIA consume únicamente la agenda publicada de SyllabIA. El docente selecciona uno o varios temas y genera una propuesta editable.
4. La IA trabaja con contexto minimizado. La propuesta queda en borrador hasta la revisión humana del docente.
5. El docente solicita software, ambientes, instrumentos, equipos o insumos asociados a la sesión. La consulta de disponibilidad no reserva el recurso.
6. La solicitud sigue `DRAFT → SUBMITTED → IN_REVIEW → APPROVED | APPROVED_WITH_CHANGES | REJECTED`.
7. El documento de solicitud captura el destinatario ingresado, la fotografía académica de la solicitud y una versión independiente; cada descarga queda auditada.

## Alcance de roles

| Rol | Planeación y horarios | Recursos | Consulta institucional |
| --- | --- | --- | --- |
| Docente | Registra su disponibilidad y planea sus sesiones | Crea, edita y envía sus solicitudes | Consulta sus sesiones y estados propios |
| Director de programa | Asigna y publica horarios de su programa | Tramita solicitudes ordinarias de su programa | Consulta su alcance |
| Decano | Consulta programación y solicitudes de su facultad | Seguimiento y escalamiento, sin aprobar ni rechazar | Solo lectura |
| Vicerrector académico | Consulta agregada institucional | Consulta agregada, sin mutar ni reservar | Solo lectura |

La autorización combina pertenencia a la IES activa, responsabilidad vigente y alcance de programa/facultad. Toda consulta sensible y mutación relevante genera auditoría; los eventos solo guardan metadatos operativos y no prompts, credenciales, secretos ni historial privado.

## Rutas principales

- `/planeaia`: agenda docente, disponibilidad y planeación asistida.
- `/planeaia/programacion`: consulta de programación para dirección y directivos.
- `/planeaia/recursos`: tablero de solicitudes con filtros y alcance institucional.
- `/planeaia/recursos/documento`: formulario accesible de destinatario y emisión versionada.
- `/api/planeaia/documentos/:id`: descarga auditada de la fotografía JSON del documento.

# CurricIA

CurricIA es el espacio de autoría y gobierno curricular por programa académico. Su núcleo es la malla: períodos definidos en Configuración, cursos con código, sigla y créditos, y relaciones de prerrequisitos.

## Responsabilidades

- Configuración administra IES, facultades, programas maestros, cursos maestros, períodos académicos y calendarios.
- CurricIA construye la malla del programa, ubica cursos, conserva versiones y crea documentos curriculares de curso.
- SyllabIA consume únicamente la malla vigente y el documento curricular vigente autorizado para planear clases, contenidos y sesiones.
- GeneraIA gestiona horarios y salones; CurricIA no crea esos datos.

CurricIA no importa documentos con IA en la versión 1.0. La importación desde documentos queda fuera de este cambio.

## Autorización institucional

La pertenencia personal a una IES o programa no concede por sí sola edición curricular. La consulta docente se deriva de una asignación vigente; la autoría, revisión, aprobación y publicación requieren una responsabilidad curricular explícita con alcance compatible. PlaneaIA administra asignaciones docentes y CurricIA conserva la estructura curricular fuente.

## Malla

La asociación del programa define la cantidad, nombre y duración de los períodos. CurricIA los muestra como columnas fijas, incluyendo columnas vacías. Doble clic o Enter sobre una columna abre la creación de un curso. Los créditos pertenecen al curso, no al período.

Las relaciones se expresan como prerrequisito -> curso dependiente. El servidor rechaza auto-relaciones, cursos fuera de la malla y ciclos.

## Documentos

Microcurrículo, programa analítico, plan de curso y plan de clase son etiquetas institucionales del mismo tipo canónico CourseCurricularDocument. Un curso puede tener documentos para varios períodos académicos.

El flujo operativo es Borrador -> En revisión -> Aprobado -> Vigente. Un reemplazo vigente deja el documento anterior como Obsoleto; después puede pasar a Archivado. Los documentos obsoletos y archivados quedan fuera del contexto operativo de SyllabIA y se conservan para trazabilidad.

## Contrato de contexto

La IES de trabajo se selecciona en el contexto global después del inicio de sesión y se conserva en `UserActiveContext`. CurricIA no muestra un selector institucional propio: solo consulta programas asociados, activos y ordenados alfabéticamente dentro de la IES activa. Para cambiar de IES se usa el control global del shell; el cambio invalida la malla y los filtros derivados del contexto anterior.

GET /api/curricia/context?programId=<id>&courseId=<id> requiere sesión y pertenencia activa al programa. Devuelve curricia-context.v1 con IES, programa, malla vigente, períodos, cursos y documentos vigentes. No expone tablas Prisma ni documentos obsoletos/archivados.

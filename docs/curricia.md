# CurricIA

CurricIA es el espacio de autoría y gobierno curricular por programa académico. Su núcleo es la malla: períodos definidos en Configuración, cursos con código, sigla y créditos, y relaciones de prerrequisitos.

## Responsabilidades

- Configuración administra IES, facultades, programas maestros, cursos maestros, períodos académicos y calendarios.
- CurricIA construye la malla del programa, ubica cursos, conserva versiones y crea documentos curriculares de curso.
- SyllabIA consume únicamente la malla vigente y el documento curricular vigente autorizado para planear clases, contenidos y sesiones.
- GeneraIA gestiona horarios y salones; CurricIA no crea esos datos.

CurricIA no importa documentos con IA en la versión 1.0. La importación desde documentos queda fuera de este cambio.

## Malla

La asociación del programa define la cantidad, nombre y duración de los períodos. CurricIA los muestra como columnas fijas, incluyendo columnas vacías. Doble clic o Enter sobre una columna abre la creación de un curso. Los créditos pertenecen al curso, no al período.

Las relaciones se expresan como prerrequisito -> curso dependiente. El servidor rechaza auto-relaciones, cursos fuera de la malla y ciclos.

## Documentos

Microcurrículo, programa analítico, plan de curso y plan de clase son etiquetas institucionales del mismo tipo canónico CourseCurricularDocument. Un curso puede tener documentos para varios períodos académicos.

El flujo operativo es Borrador -> En revisión -> Aprobado -> Vigente. Un reemplazo vigente deja el documento anterior como Obsoleto; después puede pasar a Archivado. Los documentos obsoletos y archivados quedan fuera del contexto operativo de SyllabIA y se conservan para trazabilidad.

## Contrato de contexto

GET /api/curricia/context?programId=<id>&courseId=<id> requiere sesión y pertenencia activa al programa. Devuelve curricia-context.v1 con IES, programa, malla vigente, períodos, cursos y documentos vigentes. No expone tablas Prisma ni documentos obsoletos/archivados.

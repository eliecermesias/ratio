# CurricIA — contexto del módulo

## Propósito

CurricIA es el módulo de diseño, autoría y gobierno curricular de RATIO. Su responsabilidad principal es conservar la estructura curricular oficial de cada programa académico y sus documentos curriculares versionados.

CurricIA es la fuente única de verdad para:

- programas académicos y su estructura;
- mallas curriculares y períodos;
- cursos, códigos, siglas y créditos;
- relaciones de prerrequisito;
- documentos curriculares de curso;
- estados, versiones, responsables y trazabilidad.

## Límites del módulo

Configuración administra las IES, facultades, programas maestros, cursos maestros, períodos y calendarios. CurricIA usa esos datos para construir la malla del programa.

CurricIA no administra horarios, salones ni sesiones de clase; esas responsabilidades corresponden a PlaneaIA/GeneraIA según el alcance futuro. CurricIA tampoco importa documentos mediante IA en la versión actual.

SyllabIA consume la malla vigente y el documento curricular vigente autorizado. No debe leer directamente tablas Prisma ni documentos obsoletos o archivados.

## Malla curricular

La asociación del programa define los períodos que se muestran como columnas, incluso cuando una columna no tenga cursos. Los créditos pertenecen al curso, no al período.

Las relaciones se expresan como `prerrequisito → curso dependiente`. El servidor debe rechazar:

- auto-relaciones;
- cursos que no pertenezcan a la malla;
- ciclos de prerrequisitos;
- identificadores que no pertenezcan a la IES, programa y alcance autorizados.

## Documentos curriculares

Microcurrículo, programa analítico, plan de curso y plan de clase son etiquetas institucionales de un mismo tipo canónico: `CourseCurricularDocument`. Un curso puede tener documentos para distintos períodos académicos.

El flujo de estados es:

`Borrador → En revisión → Aprobado → Vigente`

Cuando un documento nuevo pasa a vigente, el anterior pasa a `Obsoleto`; posteriormente puede archivarse. Solo el documento vigente autorizado entra en el contexto operativo de SyllabIA.

## Autorización funcional

La membresía a una IES o programa permite establecer pertenencia y contexto, pero no concede por sí sola edición curricular. La consulta docente se deriva de una asignación vigente; crear, editar, revisar, aprobar y publicar requiere una responsabilidad curricular explícita y un alcance compatible.

- `DIRECTOR_PROGRAMA`: puede editar los programas asignados.
- `DECANO`: administra su facultad y, si también es docente, puede consultar mallas activas de la IES.
- `VICERRECTOR_ACADEMICO`: conserva alcance institucional y puede consultar mallas activas de la IES.
- `DOCENTE`: consulta; no crea, edita, revisa, aprueba ni publica mallas o documentos por sí solo.

La función docente amplía lectura, pero nunca eleva el alcance de edición del cargo administrativo.

## Contrato para SyllabIA

La IES de trabajo proviene de `UserActiveContext`, seleccionado en el shell global. CurricIA no crea un selector institucional propio.

`GET /api/curricia/context?programId=<id>&courseId=<id>` requiere sesión, IES activa y pertenencia/autorización vigente. Devuelve `curricia-context.v1` con:

- IES y programa;
- malla vigente y períodos;
- cursos y relaciones curriculares;
- documento curricular vigente autorizado;
- metadatos necesarios para planear.

El contrato no expone modelos de persistencia ni rutas físicas de archivos. Toda descarga, exportación o llamada a IA debe resolver primero recurso, institución, alcance y permiso en el servidor.

## Regla de diseño

CurricIA conecta propósito institucional, perfil de egreso, competencias, resultados de aprendizaje, cursos, actividades, evaluaciones e indicadores. La información debe mantenerse versionada, trazable y reutilizable por los módulos posteriores.


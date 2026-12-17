# Proposal

## Why

SyllabIA ya solicita competencias, objetivos de aprendizaje, resultados de aprendizaje y actividades, pero el modelo actual no distingue adecuadamente entre referencias curriculares propias de la institución, marcos externos inmutables —como ABET— y contenido didáctico configurable del curso. Esto dificulta mostrar en el syllabus la relación ABET → resultado de aprendizaje y obliga a tratar configuraciones académicas diferentes como si fueran datos editables del mismo módulo.

Se necesita ahora un catálogo curricular institucional y versionado, reutilizable por CurricIA, SyllabIA, PlaneaIA, EvalIA e ImpactIA, junto con un catálogo de actividades propio de SyllabIA. La solución debe preservar una fuente única de verdad, impedir la modificación de marcos externos y mantener la trazabilidad por institución, programa, curso y versión.

## What Changes

- Crear un catálogo curricular contextual para objetivos educacionales del programa (PEO), objetivos de aprendizaje (OA), competencias y resultados de aprendizaje (RA), conservando el orden y las columnas del programa analítico USB.
- Asociar los PEO al programa académico y representar por separado el alcance técnico (`UNIVERSIDAD`, `FACULTAD`, `PROGRAMA`) y el descriptor visible del alcance (`Profesional integral`, `Liderazgo`, `Profesional Competente`).
- Permitir que cada referencia declare su origen: institucional, propia del programa, externa o marco académico.
- Incorporar marcos externos versionados, incluyendo ABET, como referencias de solo lectura e inmutables para la institución y SyllabIA.
- Permitir relacionar competencias o criterios externos con resultados de aprendizaje institucionales y mostrar esa relación en el syllabus sin duplicar ni editar el texto fuente.
- Convertir la configuración académica de SyllabIA en un menú con entradas independientes para PEO, competencias/CA, RA y actividades; permitir construir o editar las referencias propias del programa y activar/desactivar referencias externas sin editar sus textos fuente.
- Mantener una modal de asociación por curso para seleccionar competencias y RA del programa, crear la relación Competencia/CA ↔ RA y definir niveles I/R/A. Los textos fuente ABET, códigos y versiones externas no serán editables.
- Separar los objetivos del curso en objetivo general con editor enriquecido y objetivos específicos en tabla, con texto editable y selector de relación Competencia/RA.
- Ocultar del documento final la sección PEO cuando el programa no tenga objetivos educacionales configurados.
- Diferenciar objetivos educacionales del programa (PEO) de objetivos de aprendizaje del curso (OA) y resultados de aprendizaje (RA).
- Permitir configurar qué referencias curriculares aplican a una institución, programa, curso o documento, respetando el alcance autorizado.
- Crear un catálogo de estrategias de enseñanza y aprendizaje propio de SyllabIA, con 28 estrategias organizadas por categoría y con código corto, nombre, mecánica de aplicación y competencia principal.
- Permitir que la agenda seleccione estrategias mediante códigos compactos estables, mostrando la explicación completa al pasar el mouse y renderizándolas como lista no numerada en el documento y el PDF.
- Permitir que las actividades del syllabus seleccionen tipos o estrategias del catálogo, agreguen una descripción contextual y se asocien a uno o varios RA.
- Versionar referencias, relaciones y catálogos para que un cambio futuro no altere retroactivamente los syllabi ya publicados.
- Mantener SyllabIA como dueño de la configuración didáctica del syllabus, pero exponer contratos de lectura para PlaneaIA, EvalIA e ImpactIA.
- **BREAKING**: SyllabIA no podrá editar ni sobrescribir criterios ABET u otras referencias externas; las referencias propias del programa sí podrán gobernarse desde el menú académico por responsables autorizados.
- **BREAKING**: SyllabIA no podrá editar el contenido fuente de competencias, CA, RA ni criterios ABET; sí podrá agregar, cambiar o eliminar relaciones pedagógicas y niveles I/R/A propios de la definición del curso.
- **BREAKING**: las referencias curriculares no podrán persistirse como texto libre sin origen, alcance, versión y relación trazable.
- **BREAKING**: el visor de documento mostrará únicamente el visor PDF; la caracterización del curso se editará desde una modal independiente por tarjeta y los botones se ordenarán como Caracterización, Elementos y Ver documento.
- **BREAKING**: la agenda diferenciará las horas de acompañamiento presencial de las horas de acompañamiento independiente, y conservará las estrategias seleccionadas con sus códigos y etiquetas históricas.

## Capabilities

### New Capabilities

- `curricular-reference-catalog`: catálogo institucional y programático de PEO, OA, competencias y RA, con origen, alcance, versionado, estado, relaciones y marcos externos inmutables.
- `syllabia-activity-catalog`: catálogo configurable de tipos de actividad didáctica y asociación de actividades del syllabus con RA y evidencias esperadas.

### Modified Capabilities

- `syllabia-implementation`: debe consumir y mostrar referencias propias y externas, representar la relación ABET → RA, mantenerlas inmutables cuando sean fuente externa y usar el catálogo de actividades sin duplicar la fuente curricular.
- `course-curricular-documents`: debe conservar la trazabilidad de PEO, OA, competencias, RA, marcos y actividades relacionadas con el documento del curso.
- `curricular-context-contract`: debe entregar referencias curriculares autorizadas, sus versiones, origen, relaciones y estado de inmutabilidad a SyllabIA y a consumidores autorizados.

## Impact

- **Modelo de datos:** ampliar `CurricularReference` o introducir entidades relacionadas para distinguir tipos de referencia, fuentes, marcos, versiones, alcance y relaciones entre referencias; agregar catálogo y asignaciones de actividades de SyllabIA.
- **CurricIA:** conservará la autoría institucional de la estructura curricular y de las referencias que sean responsabilidad curricular; no se duplicará la fuente en SyllabIA.
- **SyllabIA:** administrará la composición del syllabus, actividades, metodologías y asociaciones pedagógicas, mostrando referencias externas en solo lectura.
- **PlaneaIA y EvalIA:** podrán consumir tipos de actividad, RA, criterios y evidencias mediante contratos versionados, sin convertirse en propietarios de la fuente.
- **ImpactIA y GovernIA:** podrán consultar relaciones y cobertura curricular para trazabilidad y aseguramiento de la calidad.
- **Autorización:** toda lectura o mutación deberá resolver IES activa, responsabilidad, alcance, programa, curso y permiso efectivo.
- **Interfaz:** se necesitarán pantallas de configuración académica con separación clara entre catálogo institucional, marcos externos bloqueados y configuración específica de SyllabIA. Cualquier cambio visual deberá conservar los criterios UI/UX del proyecto.
- **Migración:** los registros actuales de `CurricularReference`, `SyllabiaCourseDefinition` y contenido JSON deberán clasificarse, versionarse o marcarse como compatibilidad antes de habilitar edición bajo el nuevo modelo; la carga USB debe importar los 18 PEO de los seis programas documentados.
- **Fuera de alcance inicial:** importar automáticamente toda la documentación ABET desde internet; el cambio debe soportar un catálogo externo versionado y cargado por un mecanismo controlado, pero la fuente y el proceso de carga se definirán en el diseño.

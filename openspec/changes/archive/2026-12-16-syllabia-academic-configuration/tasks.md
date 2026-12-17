# Tasks

## 1. Modelo de referencias y actividades

- [x] 1.1 Definir enums y metadatos para PEO, OA, competencia, RA y criterio de marco, incluyendo origen, alcance, versión, estado, código externo e inmutabilidad; verificar que el modelo diferencie referencias institucionales, programáticas y externas.
- [x] 1.2 Crear las entidades y restricciones para marcos externos, referencias curriculares y relaciones entre referencias, incluyendo la relación ABET → RA; verificar unicidad por IES, programa, tipo, código y versión y consistencia de institución/programa.
- [x] 1.3 Crear las entidades para catálogo base de actividades, personalización por IES, actividad contextual de SyllabIA y relaciones actividad–RA/evidencia; verificar que las claves incluyan la versión del tipo usado.
- [x] 1.4 Generar y aplicar la migración Prisma/PostgreSQL en una base limpia y verificar que las restricciones de claves foráneas, índices y estados se creen correctamente.

## 2. Autorización y gobierno

- [x] 2.1 Integrar la resolución de IES activa, responsabilidad, alcance y permiso con el catálogo curricular y el catálogo de actividades; verificar denegación por defecto para una asociación sin responsabilidad compatible.
- [x] 2.2 Implementar reglas de inmutabilidad para marcos externos y referencias bloqueadas; verificar que ninguna acción de CurricIA o SyllabIA pueda editar o eliminar un criterio ABET.
- [x] 2.3 Añadir auditoría para creación, importación, relación, publicación, desactivación, consulta sensible y rechazo de referencias y actividades; verificar actor, IES, alcance, versiones, resultado y fecha.
- [x] 2.4 Añadir pruebas de aislamiento entre IES y programas, incluyendo un usuario que sea director en una IES y docente en otra; verificar que los permisos de una IES no se hereden en la otra.

## 3. Catálogo curricular institucional

- [x] 3.1 Implementar servicios de lectura y mutación para PEO, OA, competencias y RA con alcance institucional/programático y flujo de vigencia; verificar creación, edición autorizada, desactivación y consulta filtrada.
- [x] 3.2 Implementar el cargador controlado de marcos externos mediante un manifiesto versionado con identificadores, texto, fuente y evidencia; verificar carga idempotente y rechazo de cambios sobre una versión publicada.
- [x] 3.3 Implementar la gestión de relaciones entre PEO, competencias, criterios externos y RA; verificar que ABET se relacione con RA sin duplicar ni modificar el texto del marco.
- [x] 3.4 Crear las pantallas de Configuración académica para catálogo curricular y marcos externos bloqueados; verificar que el usuario vea claramente origen, versión, estado, alcance e inmutabilidad.
- [x] 3.5 Modelar el descriptor visible del alcance PEO y asociar cada PEO al programa; importar los 18 PEO USB y verificar el orden `PEO Id`, `PEO Alcance`, `PEO` por programa.

## 4. Catálogo de actividades de SyllabIA

- [x] 4.1 Cargar el catálogo base de 28 estrategias de enseñanza y aprendizaje, con categoría, código estable, código corto, nombre, mecánica de aplicación y competencia principal; verificar que la carga sea repetible sin duplicados.
- [x] 4.2 Implementar activación, desactivación, personalización y versionado de tipos por IES sin modificar el catálogo base ni otras instituciones; verificar que los tipos históricos permanezcan resolubles.
- [x] 4.3 Integrar actividades y estrategias versionadas en `SyllabiaCourseDefinition`, incluyendo descripción contextual, modalidad, dedicación, orden, relaciones con RA/evidencias y compatibilidad de códigos históricos; verificar rechazo de tipos inactivos o de otra IES.
- [x] 4.4 Añadir la edición de actividades al flujo de SyllabIA y verificar que una actividad se pueda consultar, modificar o eliminar solo dentro del alcance autorizado del curso.

## 5. Contratos y módulos consumidores

- [x] 5.1 Actualizar `curricia-context.v1` con referencias curriculares, origen, versión, relaciones, estado de inmutabilidad y actividades aplicables; verificar que no exponga modelos Prisma, rutas físicas ni datos de otra IES.
- [x] 5.2 Actualizar `syllabia-course-definition.v1` para mostrar ABET relacionado con RA y entregar actividades versionadas; verificar compatibilidad o migración explícita desde el contrato anterior.
- [x] 5.3 Implementar consumidores de lectura para PlaneaIA, EvalIA e ImpactIA sin permitir mutaciones fuera del módulo propietario; verificar que reciban únicamente datos publicados y autorizados.
- [x] 5.4 Actualizar el syllabus para mostrar PEO, OA, competencias, RA y criterios ABET relacionados, diferenciando claramente contenido fuente de contenido editable; verificar modo solo lectura para referencias inmutables.
- [x] 5.5 Mantener la modal de Competencias, CA, RA y relación editable para las relaciones pedagógicas del curso, conservando los campos fuente y ABET en solo lectura; verificar edición de niveles I/R/A y alta, cambio y eliminación de relaciones dentro del alcance autorizado.
- [x] 5.6 Rechazar en servidor cualquier mutación directa del código, texto, origen o versión de competencias, CA, RA y ABET desde SyllabIA, aunque la definición del syllabus esté en borrador; verificar que las relaciones pedagógicas válidas sí se guarden y auditen.
- [x] 5.7 Convertir la configuración académica de SyllabIA en un menú con `PEO`, `Competencias/CA`, `RA` y actividades; verificar tablas independientes, activación/desactivación y edición autorizada de referencias propias.
- [x] 5.8 Hacer que la modal por curso consulte el catálogo completo del programa y permita seleccionar Competencia/RA, crear/eliminar relaciones y asignar I/R/A; verificar que no dependa de referencias previamente pegadas al documento.
- [x] 5.9 Separar objetivos del curso en objetivo general enriquecido y objetivos específicos en `table-grid` con selector de relación Competencia/RA; verificar alta, edición, eliminación y migración del contenido legado.

## 6. Migración y compatibilidad

- [x] 6.1 Clasificar los `CurricularReference` existentes y las referencias de `SyllabiaCourseDefinition` por tipo, origen, alcance y versión; verificar que los casos ambiguos queden marcados como legado sin inventar procedencia.
- [x] 6.2 Migrar actividades reconocibles del JSON existente al catálogo y conservar las no reconocibles en modo compatibilidad; verificar que ningún syllabus histórico pierda contenido ni relaciones.
- [x] 6.3 Crear snapshots de referencias, relaciones y tipos de actividad al publicar un documento o syllabus; verificar que cambios posteriores no modifiquen publicaciones históricas.
- [x] 6.4 Documentar la fuente y versión del manifiesto ABET aprobado para la carga inicial; verificar que el contenido importado quede bloqueado para edición institucional. Se adopta `ABET-EAC-2026-2027`, basado en *Criteria for Accrediting Engineering Programs* de ABET, edición 2026–2027, con fuente y política de inmutabilidad documentadas en `references/abet-manifest.md`.
- [x] 6.5 Migrar o clasificar PEO, objetivos generales y específicos existentes sin perder contenido; verificar que los programas sin PEO oculten la sección correspondiente del documento.

## 7. Interfaz y experiencia de usuario

- [x] 7.1 Diseñar la navegación contextual entre Configuración académica y Configuración de SyllabIA, reutilizando el shell, tokens y componentes existentes; verificar que el usuario comprenda qué es fuente institucional, marco externo y configuración didáctica.
- [x] 7.2 Implementar tablas responsive o tarjetas equivalentes para referencias, relaciones y actividades; verificar en 375, 768, 1024 y 1440 px que no exista desbordamiento horizontal inesperado.
- [x] 7.3 Implementar etiquetas visibles, ayuda persistente, foco visible, nombres accesibles, estados de solo lectura/bloqueado, errores inline y resumen de errores; verificar navegación completa con teclado y lector de pantalla.
- [x] 7.4 Aplicar la guía UI/UX del proyecto: controles nativos, objetivos táctiles adecuados, feedback de carga/éxito/error, contraste mínimo y soporte de `prefers-reduced-motion`; verificar manualmente light/dark mode y tamaños de texto ampliados.
- [x] 7.5 Ajustar la experiencia de configuración y documento para mostrar la jerarquía PEO/competencias/RA, ocultar secciones vacías, usar estrategias compactas con ayuda contextual, renderizar la agenda con estrategias completas y horas separadas, y separar el visor PDF de la caracterización; verificar responsive y alineación de los `table-grid`.

## 8. Verificación integral

- [x] 8.1 Añadir pruebas unitarias para clasificación, versionado, relaciones, inmutabilidad, actividades y snapshots; verificar casos válidos, inválidos y de fuente desactualizada.
- [x] 8.2 Añadir pruebas de integración para APIs, Server Actions, contratos y archivos de syllabus; verificar que una URL o identificador manipulado no cruce IES, programa ni alcance.
- [x] 8.3 Ejecutar lint, pruebas unitarias, integración e interfaz; verificar que el cambio no rompa CurricIA, SyllabIA, autorización ni contratos existentes.
- [x] 8.4 Validar el cambio OpenSpec en modo estricto y revisar coherencia entre propuesta, specs, diseño, tareas y documentación funcional.
- [x] 8.5 Ejecutar pruebas de PEO por programa, menú de configuración, asociación completa del curso, objetivos específicos y ocultamiento de PEO; verificar unitarias, integración, interfaz, lint, TypeScript y build.

## Workflow follow-up

- Revisar la fuente y versión del catálogo ABET con el responsable académico antes de cargar datos externos en producción.
- Archivar el cambio únicamente después de completar la verificación y aprobar la migración.

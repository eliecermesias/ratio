# Proposal

## Why

CurricIA ya permite construir la malla y documentar cursos, pero todavía no representa el proceso completo de gestión curricular de un programa. Se necesita ordenar la autoría desde el perfil de egreso hasta la malla, los saberes y la evaluación por competencias, conservando trazabilidad cuando la malla ya existe y adaptándose a las decisiones de cada IES.

## What Changes

- Incorporar el perfil de egreso como punto de partida del programa y relacionarlo con sus competencias.
- Organizar la jerarquía curricular: perfil de egreso → competencias → objetivos específicos y OA → RA → malla curricular → cursos y documentos.
- Permitir documentar una malla que ya existe o fue construida previamente, registrando su fuente, versión, responsable y estado de validación. Esto no incorpora todavía importación automática de archivos ni extracción con IA.
- Incorporar saberes de Hacer, Conocer y Ser como dimensiones opcionales orientadas al desarrollo de la persona; cada IES o programa podrá activar solo las dimensiones que utilice.
- Permitir definir si un programa aplica evaluación por competencias y, cuando aplique, relacionar competencias/RA con criterios, evidencias, instrumentos y resultados de evaluación.
- Incorporar autoría microcurricular por unidad o módulo: objetivos específicos, temas, materiales, actividades previas/durante/posteriores, horas y evaluación.
- Relacionar cada curso de la malla con semestre, créditos, competencias y RA trabajados, conservando la matriz de asociación del plan de estudios.
- Incorporar listas maestras y validaciones de consistencia para códigos, relaciones competencia–RA, saberes, horas, unidades y alertas de diligenciamiento.
- Mantener versionamiento, estados, auditoría, aislamiento por IES/programa y entrega del contexto curricular autorizado a SyllabIA.
- Mantener la nomenclatura institucional de microcurrículo, programa analítico, plan de curso y plan de clase como documentos de curso equivalentes.

## Capabilities

### New Capabilities

- `curricular-program-framework`: perfil de egreso, competencias, objetivos, RA, saberes opcionales y reglas de evaluación por competencias de un programa.
- `microcurricular-authoring`: diseño microcurricular por curso, unidad o módulo, con saberes, contenidos, actividades, evaluación, horas y validaciones.

### Modified Capabilities

- `curricular-reference-catalog`: ampliar el catálogo y las relaciones para soportar el perfil de egreso, competencias, objetivos específicos, OA y RA dentro de la jerarquía del programa.
- `curricular-map`: documentar y validar mallas existentes, además de relacionar la malla con el marco curricular del programa.
- `course-curricular-documents`: incorporar saberes, alineación curricular y evaluación por competencias en los documentos de curso.
- `curricular-context-contract`: entregar a SyllabIA el marco curricular autorizado junto con la malla, RA y documentos vigentes.

## Impact

- Nuevos modelos y relaciones Prisma/PostgreSQL para el marco curricular del programa, saberes, política de evaluación y trazabilidad de mallas existentes.
- Nuevas vistas y modales bajo `/curricia` para gestionar el perfil, la jerarquía curricular, los saberes, la evaluación y la documentación de una malla existente.
- Ampliación de los contratos de contexto consumidos por SyllabIA, sin exponer tablas internas ni referencias fuera del alcance autorizado.
- Aplicación de la guía UI/UX existente: flujo progresivo, jerarquía visible, controles accesibles, estados vacíos, foco, responsive y nomenclatura configurable por IES.

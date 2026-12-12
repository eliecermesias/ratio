# Proposal

## Why

SyllabIA necesita recibir el contexto curricular vigente o en borrador autorizado de CurricIA para definir los contenidos y la experiencia formativa de cada curso, sin duplicar ni modificar la información curricular oficial. Este cambio establece una definición propia, versionable y trazable que conecta competencias, objetivos y resultados de CurricIA con contenidos, actividades, perfiles de ingreso/salida y criterios de dominio.

## What Changes

- Crear el dominio de definición de contenidos y experiencia formativa de SyllabIA, separado de la autoría curricular de CurricIA.
- Construir un espacio inicial de SyllabIA que consuma `curricia-context.v1` mediante la IES activa, programa, curso y versión de malla/documento autorizados.
- Permitir crear definiciones versionadas vinculadas a la fuente de CurricIA, sin copiar como datos propios las competencias, objetivos o resultados recibidos.
- Permitir gestionar contenidos, metodologías, actividades, bibliografía y evidencias esperadas propias de SyllabIA.
- Incorporar perfil de ingreso al curso, perfil de salida del curso y criterios para determinar dominio de conocimientos más allá de una calificación numérica.
- Mantener la separación de responsabilidades: SyllabIA no modifica mallas, competencias, objetivos, resultados de aprendizaje ni documentos fuente de CurricIA.
- Aplicar responsabilidad, alcance, permiso, vigencia institucional y auditoría a la lectura y gestión de definiciones.
- Definir contratos para que PlaneaIA consuma la definición curricular y para que EvalIA registre evidencias y dominio alcanzado.
- Mantener fuera de este cambio el período académico, grupos, docentes, sesiones, horarios, salones, calificaciones y generación avanzada de materiales con IA.

## Implementación documentada

- CurricIA queda limitada a la gestión de la malla curricular; la creación y administración de documentos de curso pertenece a SyllabIA.
- La definición formativa del curso no depende del período académico. `academicPeriod` queda opcional y el período operativo corresponde a PlaneaIA.
- SyllabIA crea el documento desde el curso seleccionado y solicita únicamente los datos de caracterización que no provienen de CurricIA.
- Mientras no exista documento se muestra únicamente la acción de creación. Después de crearlo se habilitan las acciones de agregar elementos y consultar el documento consolidado.
- La caracterización puede editarse desde el documento consolidado y la eliminación del documento se ofrece como acción explícita, respetando las definiciones asociadas.

## Capabilities

### New Capabilities

- `syllabia-implementation`: Definiciones de contenidos, experiencia formativa y dominio del curso, versionadas y trazables a un contexto vigente o en borrador autorizado de CurricIA.

### Modified Capabilities

- Ninguna. El contrato existente `curricular-context-contract` se consume como dependencia y conserva la responsabilidad de entregar únicamente contexto curricular autorizado, vigente o en borrador.

## Impact

- Nuevas entidades Prisma y migración para la definición de contenidos y dominio de SyllabIA.
- Nuevos servicios de dominio, acciones de servidor, páginas y pruebas para `/syllabia`.
- Integración de lectura con `GET /api/curricia/context` y con el resolvedor institucional de autorización.
- Registro de auditoría para lecturas sensibles, creación, actualización de borradores y cambios de estado.
- Contratos de salida para PlaneaIA y EvalIA, sin implementar todavía esos módulos.
- No se modifica la semántica ni la titularidad de `CourseCurricularDocument`; sus datos son insumos de CurricIA y SyllabIA no los escribe.

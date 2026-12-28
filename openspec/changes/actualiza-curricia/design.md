# Design

## Context

CurricIA ya cuenta con malla por programa, catálogo de referencias curriculares, documentos de curso versionables y un contrato de contexto para SyllabIA. Ver `proposal.md` y las seis especificaciones de este cambio. El diseño debe ampliar esas capacidades sin mover a CurricIA la administración maestra de IES, facultades, programas, cursos o períodos.

## Goals / Non-Goals

**Goals:**

- Representar el marco curricular completo de un programa con versiones y trazabilidad.
- Convertir el marco y la malla en un diseño microcurricular reutilizable por curso, unidad o módulo.
- Hacer visible el flujo de autoría desde el perfil de egreso hasta la malla y los documentos de curso.
- Permitir documentar una malla existente mediante registro y validación manual.
- Mantener opcionales las dimensiones Hacer, Conocer y Ser y la evaluación por competencias.
- Entregar a SyllabIA un contexto autorizado, versionado y coherente.
- Aplicar una experiencia progresiva, accesible y responsive con la guía `ui-ux-pro-max`.

**Non-Goals:**

- No importar todavía archivos Word, Excel o PDF con IA ni extraer automáticamente una malla.
- No reemplazar la configuración de IES, facultades, programas maestros, cursos ni períodos académicos.
- No convertir la evaluación por competencias en requisito universal.
- No permitir que SyllabIA modifique las fuentes curriculares de CurricIA.
- No reproducir literalmente una plantilla Excel como pantalla; sus listas, relaciones y validaciones se convertirán en datos y vistas web.

## Decisions

### 1. Marco curricular como agregado versionado

Crear un agregado de marco curricular por programa con versiones publicables. Cada versión tendrá un perfil de egreso y relaciones tipadas hacia competencias, objetivos específicos/OA y RA. Se conservarán las versiones consumidas por mallas y documentos vigentes.

Se reutilizará el catálogo curricular existente para las referencias y se agregará una capa de relaciones de derivación, en lugar de duplicar el texto de competencias y RA dentro de cada documento. Así se conserva una fuente única y se evita sobrescribir históricos.

Alternativa descartada: guardar toda la jerarquía como JSON dentro del programa. Simplifica la primera pantalla, pero dificulta versionamiento, validación, auditoría y consultas de SyllabIA.

### 2. Saberes y evaluación como políticas configurables

El programa tendrá una configuración de dimensiones de saber (`HACER`, `CONOCER`, `SER`) y una política de evaluación por competencias. Los documentos solo mostrarán campos, matrices o validaciones para las dimensiones activas. La dimensión Ser no será obligatoria por defecto.

Cuando la evaluación esté activa, sus relaciones se almacenarán como una matriz versionable entre competencia/RA, criterio, evidencia, instrumento y resultado. Cuando esté inactiva, el documento conservará sus evaluaciones ordinarias sin exigir esa matriz.

Alternativa descartada: activar las tres dimensiones y la evaluación en todos los programas. No respeta la diversidad de nomenclaturas y modelos pedagógicos de las IES.

### 3. Malla existente sin importación automática

Una malla ya creada se registrará mediante una acción de “Documentar malla existente”. El formulario solicitará fuente declarada, versión, responsable, fecha y notas; después permitirá revisar cursos, períodos, relaciones y alineación con el marco curricular.

El registro no leerá ni transformará archivos. Una futura versión podrá incorporar un proceso de importación asistido por IA sin romper este modelo, usando el registro documental como destino de validación humana.

### 4. Flujo de interfaz progresivo

CurricIA mostrará un flujo por etapas: Perfil de egreso, Competencias, Objetivos y OA, RA, Malla, Saberes, Unidades, Actividades, Evaluación y Validación. Cada etapa tendrá estado `Pendiente`, `En construcción`, `Validado` o `Publicado`, pero no bloqueará la edición exploratoria de la etapa siguiente salvo las reglas de publicación.

La interacción principal usará tablas editables, relaciones en modales amplias y un resumen de trazabilidad. Se conservará la malla gráfica para cursos y prerrequisitos; el marco curricular se gestionará con tablas y paneles de relaciones, evitando depender de un canvas para información textual.

La plantilla microcurricular se traducirá a vistas operativas: listas maestras con códigos únicos; una matriz Competencias–Saberes–RA; unidades con horas y enfoque; temas y materiales; actividades clasificadas como previas, durante y posteriores; y una tabla de evaluación con criterios, mecanismos, RA, actividades y saberes. Cada vista mostrará controles de integridad y el origen de sus relaciones.

La UI aplicará los criterios de `ui-ux-pro-max`: jerarquía visual clara, una acción primaria por vista, labels visibles, targets táctiles de al menos 44 px, foco visible, `aria-label` en iconos, feedback de guardado, navegación por teclado, responsive 375/768/1024/1440 y `prefers-reduced-motion`. Las acciones destructivas y las publicaciones requerirán confirmación.

### 5. Persistencia, seguridad y contrato

Todas las entidades nuevas pertenecerán a IES y programa, registrarán creador, fechas, versión y auditoría. Las Server Actions y el contrato de contexto resolverán autorización por responsabilidad y alcance antes de leer o mutar relaciones.

El contrato `curricia-context.v1` se ampliará con el marco vigente, dimensiones activas, política de evaluación y estado de documentación de la malla. Las versiones obsoletas se mantendrán para trazabilidad, pero no se entregarán como contexto operativo.

## Risks / Trade-offs

- **[Riesgo]** La jerarquía curricular puede volverse demasiado compleja para una primera visita. → Usar flujo progresivo, estados de avance, ayudas contextuales y mostrar solo los campos aplicables.
- **[Riesgo]** Las IES pueden usar términos distintos para objetivos, competencias y RA. → Mantener tipos canónicos con etiquetas institucionales configurables y conservar el texto original.
- **[Riesgo]** Una malla existente puede no tener fuente verificable. → Permitir estado pendiente, registrar la declaración de origen y exigir validación antes de publicarla.
- **[Riesgo]** La matriz de evaluación puede crecer demasiado. → Filtrar por competencia, RA, curso y período; paginar tablas y reservar el canvas para relaciones espaciales.
- **[Riesgo]** Una referencia cambia después de ser usada por un documento vigente. → Versionar referencias y congelar la versión efectiva en cada publicación.
- **[Riesgo]** La plantilla contiene relaciones y códigos que pueden quedar desincronizados al pasarlos a la aplicación. → Usar identificadores internos, validaciones de integridad y una vista de alertas equivalente a la hoja de validación.

## Migration Plan

1. Crear el agregado versionado del marco curricular y sus relaciones con el catálogo existente.
2. Crear configuraciones opcionales de saberes y evaluación por competencias por programa.
3. Crear el registro de documentación de mallas existentes y sus estados de validación.
4. Crear unidades, temas, materiales, actividades y evaluaciones trazables dentro de los documentos de curso.
5. Incorporar listas maestras, controles de códigos y alertas de consistencia.
6. Ampliar el contrato de contexto para SyllabIA y aplicar filtros de autorización.
7. Incorporar la navegación progresiva y las tablas/modales responsive.
8. Hacer backfill conservador: los programas existentes comenzarán sin dimensiones opcionales activas y las mallas existentes quedarán como no documentadas hasta que un responsable las valide.
9. Verificar migraciones, aislamiento multi-IES, versionamiento, accesibilidad y regresión visual. Si falla el despliegue, revertir solo las migraciones de este cambio.

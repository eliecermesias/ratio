# Design

## Context

CurricIA conserva la malla y los documentos curriculares vigentes o en borrador autorizado, y expone `curricia-context.v1` como insumo autorizado. SyllabIA debe recibir esa estructura para definir los contenidos y la experiencia formativa del curso, sin convertirse en una segunda fuente para competencias, objetivos o resultados de aprendizaje.

El período académico, el grupo, el docente y las sesiones pertenecen a PlaneaIA. EvalIA registra evidencias y logro; SyllabIA define los criterios que permiten evaluar dominio de conocimientos.

## Goals / Non-Goals

**Goals:**

- Crear una definición propia y versionada de contenidos y experiencia formativa.
- Referenciar elementos de CurricIA sin duplicar sus descripciones ni permitir su edición.
- Gestionar perfil de ingreso, perfil de salida y criterios observables de dominio.
- Entregar insumos claros a PlaneaIA y EvalIA sin asumir sus responsabilidades.
- Conservar el estilo visual de CurricIA y ajustar únicamente los tonos de marca de SyllabIA.

**Non-Goals:**

- Gestionar períodos académicos, grupos, docentes, sesiones, horarios o salones.
- Registrar calificaciones o resultados individuales de estudiantes.
- Editar mallas, competencias, objetivos o resultados de aprendizaje de CurricIA.
- Reemplazar el perfil de egreso institucional de CurricIA.
- Consultar el mercado obligatoriamente para todos los cursos.
- Generar materiales con IA en esta entrega.

## Decisions

### 1. Entidad propia de definición de curso

Crear una entidad de SyllabIA para la definición detallada del curso con `institutionId`, `programId`, `courseId`, `sourceMapId`, `sourceMapVersion`, `sourceDocumentId`, `sourceDocumentVersion`, `sourceFingerprint`, `content`, `entryProfile`, `exitProfile`, `masteryCriteria`, `status`, `version`, `createdById`, `createdAt` y `updatedAt`.

No se incluye `academicPeriod` como clave de la definición. La vinculación con un período operativo se resolverá en PlaneaIA mediante la definición publicada y la fuente curricular seleccionada.

**Alternativa descartada:** una entidad por período académico. Mezclaría la definición estable del curso con su ejecución temporal y produciría duplicación por cada grupo o semestre.

### 2. CurricIA como fuente referenciada

La definición guarda identificadores y versiones de la malla y documento fuente. Competencias, objetivos y resultados se muestran resolviendo referencias autorizadas desde CurricIA; no se copian como campos editables en SyllabIA.

Los campos curriculares que hoy existan en `CourseCurricularDocument` se tratan como insumos de compatibilidad. SyllabIA no los escribe. Una futura migración de responsabilidades deberá retirar o delimitar esos campos en CurricIA con un cambio OpenSpec separado si resulta necesario.

**Alternativa descartada:** copiar el texto completo de RA, competencias u objetivos. La copia se desactualizaría y permitiría que dos módulos afirmaran ser dueños del mismo dato.

### 3. Contenido propio de SyllabIA

`content` contiene registros editables de contenidos, metodologías y actividades mediante un table-grid con altas y bajas de filas. Cada actividad o evidencia que se alinee con un elemento curricular guarda su identificador de referencia, no una segunda descripción del elemento fuente.

El perfil de ingreso del curso expresa conocimientos previos requeridos; el perfil de salida expresa capacidades que el estudiante debe demostrar. Ambos son distintos del perfil de ingreso o egreso institucional de CurricIA y se editan mediante texto enriquecido.

### 4. Dominio más allá de la calificación

`masteryCriteria` define criterios observables asociados a resultados referenciados, evidencias esperadas e instrumentos posibles. SyllabIA define el criterio; EvalIA registra la evidencia y calcula el logro individual.

**Alternativa descartada:** hacer que SyllabIA calcule o almacene la aprobación del estudiante. Eso mezclaría definición pedagógica con evaluación y expediente académico.

### 5. Versionamiento y estados

Usar un estado propio de definición: `DRAFT`, `IN_REVIEW`, `APPROVED` y `PUBLISHED`. Cada publicación conserva la versión anterior y la referencia exacta a la fuente curricular usada.

Si CurricIA publica una nueva versión de malla o documento, la definición no cambia automáticamente: se marca como desactualizada y se ofrece crear una nueva versión basada en la fuente nueva.

### 6. Contratos entre módulos

El contrato `syllabia-course-definition.v1` entregará contenido propio, perfiles, criterios de dominio y referencias curriculares autorizadas.

PlaneaIA consumirá la definición publicada para asociarla a su período, grupo, docente y sesiones. EvalIA consumirá los criterios de dominio para registrar evidencias. Ninguno de los dos contratos concede propiedad sobre la fuente de CurricIA.

### 7. Experiencia visual

La pantalla `/syllabia` conservará la composición visual de CurricIA: shell, jerarquía tipográfica, espaciado, componentes compartidos, tablas, formularios, menús, estados y patrones responsive. No se introducirá un layout alternativo.

La diferenciación será únicamente cromática mediante tokens semánticos de SyllabIA: acento `#13AE69`, profundo `#087B49` y superficie suave `#E8F8F0`. Se mantendrán contraste accesible, foco visible, etiquetas asociadas, estados de carga/error, navegación por teclado, objetivos táctiles y soporte de `prefers-reduced-motion`.

### 8. Documento de curso como responsabilidad de SyllabIA

CurricIA conserva la malla y sus elementos curriculares; no ofrece acciones para crear documentos de curso. SyllabIA crea un documento por curso a partir de esa fuente y solicita solamente los campos de caracterización que no pueden inferirse de CurricIA. La definición permanece independiente del período académico.

La tarjeta del curso presenta solo la acción de crear cuando aún no existe documento. Una vez creado, presenta las acciones de agregar elementos y consultar el documento consolidado. La caracterización se puede editar desde el encabezado o mediante doble clic en su sección, y la eliminación se ejecuta como acción explícita con validación de dependencias.

## Risks / Trade-offs

- **[Riesgo]** El contenido JSON actual de CurricIA mezcla campos que conceptualmente pasarán a SyllabIA. → **Mitigación:** tratarlo como entrada de compatibilidad, no escribirlo desde SyllabIA y planear cualquier migración como cambio separado.
- **[Riesgo]** Una definición puede quedar basada en una malla o documento anterior. → **Mitigación:** guardar versiones y huella fuente, marcar desactualización y exigir revisión antes de publicar.
- **[Riesgo]** Se interprete el criterio de dominio como una calificación alternativa. → **Mitigación:** separar criterios en SyllabIA de evidencias y resultados individuales en EvalIA.
- **[Riesgo]** La nueva pantalla rompa la coherencia de CurricIA. → **Mitigación:** reutilizar componentes y tokens estructurales existentes; limitar cambios a la paleta de SyllabIA.

## Migration Plan

1. Aplicar una migración aditiva para las entidades, estados, versiones, referencias y auditoría de SyllabIA.
2. Mantener intactas las tablas y acciones existentes de CurricIA durante esta entrega.
3. Habilitar la creación de definiciones nuevas sin migrar automáticamente documentos históricos.
4. Verificar que ninguna acción de SyllabIA escriba competencias, objetivos, RA o contenido fuente de CurricIA.
5. Integrar posteriormente PlaneaIA y EvalIA mediante sus contratos, sin mover a SyllabIA los datos operativos de esos módulos.
6. Si se revierte, retirar navegación y acciones nuevas sin borrar información de CurricIA.

## Open Questions

- La taxonomía exacta de contenidos y la estructura de `masteryCriteria` puede concretarse en el diseño detallado de la primera implementación.

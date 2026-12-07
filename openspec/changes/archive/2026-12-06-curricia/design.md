# Design

## Context

La aplicación actual tiene catálogo oficial de IES y programas, contexto activo y un dashboard modular, pero no tiene todavía un modelo de autoría curricular implementado. La configuración existente será la fuente de datos maestros; CurricIA construirá sobre ella la malla del programa y los documentos de curso. Ver `proposal.md` y las tres especificaciones del cambio para el alcance observable.

## Goals / Non-Goals

**Goals:**

- Modelar una malla propia por programa con períodos curriculares, cursos, créditos, posiciones y prerrequisitos.
- Soportar nomenclatura configurable: semestre, período, trimestre o año.
- Proporcionar un editor visual de nodos y conectores con guardado como borrador y versionamiento.
- Unificar microcurrículo, programa analítico, plan de curso y plan de clase bajo un documento curricular de curso con etiqueta institucional.
- Entregar un contrato de lectura seguro para SyllabIA.

**Non-Goals:**

- No duplicar ni editar IES, facultades, programas, cursos maestros, períodos académicos ni calendarios de Configuración.
- No gestionar horarios, salones, sesiones de clase ni materiales generados.
- No importar documentos con IA en v1.
- No permitir que el canvas sea la única forma de operar la malla.

## Decisions

### 1. Separar período curricular de período académico

La asociación del programa en Configuración define la cantidad de períodos de la malla, su etiqueta visible (semestre, período académico, módulo, trimestre o año) y su duración. CurricIA leerá esa configuración y renderizará una grilla fija ordenada de 1 a N; no creará ni eliminará períodos estructurales desde el canvas. Si la cantidad aumenta, aparecen nuevas columnas vacías. Si se intenta reducirla y existen cursos en las columnas que desaparecerían, la operación se bloquea hasta reubicar esos cursos.

`CurricularTerm` representa la posición ordenada del curso dentro del plan y conserva columnas vacías. El `AcademicPeriod` de Configuración —por ejemplo `2027-1`— se usará para crear documentos de curso y no se mezclará con la posición de la malla. El estado inicial sin cursos se muestra como una grilla vacía configurada por el programa, no como un período 0 publicable.

### 2. Malla como agregado versionado

Una malla pertenece a un programa y contiene términos, ubicaciones de curso y relaciones de prerrequisito. La ubicación tendrá créditos aplicables a esa malla, tipo obligatorio/electivo, área y posición. El curso maestro conservará su identidad y podrá reutilizarse en otras mallas con valores diferentes.

Las versiones de malla conservarán una instantánea de términos, ubicaciones y conectores. Publicar una nueva versión dejará la anterior en historial de solo lectura.

### 3. Canvas de nodos y conectores

La primera implementación usará un canvas de nodos con columnas fijas por término curricular configurado, tarjetas de curso y conectores direccionales. La experiencia tomará de Cisco Packet Tracer la paleta/área de trabajo y el modo de conectar elementos, de Lucidchart el canvas de diagramación, de Mi Malla la lectura por períodos, créditos y prerrequisitos, y de Outcomap la relación con resultados y acreditación. La interacción principal será doble clic sobre una columna para crear un curso —con el período ya seleccionado—, arrastrar cursos entre columnas y conectar un prerrequisito con su curso dependiente.

Se elegirá una librería especializada de nodos/conectores compatible con React y Next.js, preferiblemente React Flow (`@xyflow/react`), antes que desarrollar un motor gráfico propio. El canvas incluirá zoom, paneo, ajuste a pantalla, minimapa y controles; las columnas no podrán moverse libremente porque representan la estructura configurada del programa.

El canvas no será la fuente exclusiva de operaciones: cada nodo tendrá menú de propiedades y existirán acciones de teclado para mover de término, cambiar posición y agregar/quitar prerrequisitos. El servidor validará que no haya auto-relaciones, ciclos ni referencias fuera de la misma malla.

### 4. Documento curricular de curso único

La base usará un tipo canónico de documento de curso. La etiqueta visible será una configuración de la IES/programa: microcurrículo, programa analítico, plan de curso o plan de clase. El documento exigirá curso, programa, malla y período académico; podrá existir más de uno para el mismo curso en períodos distintos y conservará su estado y versión.

### 5. Estados y reemplazos

Los documentos y mallas tendrán estados de autoría compatibles con `Borrador`, `En revisión`, `Aprobado`, `Vigente`, `Obsoleto` y `Archivado`. Los cambios menores crearán una nueva versión del mismo agregado. Los cambios estructurales o de período crearán un agregado reemplazante y enlazarán el anterior. Al publicar el reemplazo, el anterior pasará a `Obsoleto`; `Archivado` será una transición posterior de solo lectura.

### 6. Contrato para SyllabIA

El contrato de lectura se construirá desde consultas de dominio, no exponiendo tablas Prisma. Entregará IES, programa, malla vigente, término curricular, curso, créditos, prerrequisitos, RA, contenidos y documento vigente, filtrados por autorización. Documentos obsoletos/archivados solo estarán disponibles en endpoints de trazabilidad autorizados.

### 7. Rendimiento y UX

La dirección visual será minimalista tipo Swiss: grid visible, jerarquía tipográfica clara, espacios consistentes y superficies sobrias, conservando los tokens azules de RATIO en lugar de introducir una paleta paralela. Los iconos serán SVG de una sola familia —Heroicons— y nunca emojis estructurales.

La malla cargará cursos por programa y versión, reservará espacio para el canvas y evitará renderizar conexiones innecesarias fuera del viewport cuando el tamaño lo requiera. El canvas se dividirá dinámicamente en Next.js para no penalizar la carga inicial y tendrá un placeholder estable mientras carga. Se aplicarán controles táctiles de al menos 44px, foco visible de alto contraste, navegación por teclado, mensajes de error junto a la acción, `aria-live` para confirmaciones, `prefers-reduced-motion` y responsive para 375/768/1024/1440px.

Arrastrar nunca será la única operación: cada curso tendrá acciones equivalentes para mover de período, reordenar y crear/eliminar prerrequisitos. La modal de doble clic tendrá título descriptivo, foco inicial en el primer campo, cierre explícito, retorno del foco al canvas, labels visibles, `inputmode` adecuado, resumen de errores enfocable y confirmación de cambios sin desplazar el tablero. Los overlays respetarán `z-index`, `scroll-padding` y no ocultarán el foco.

El canvas tendrá zoom, paneo, ajuste a pantalla y un minimapa solo cuando la cantidad de nodos lo justifique. El minimapa, los controles y las flechas tendrán nombres accesibles o texto alternativo; la información no dependerá únicamente del color. Los estados de carga, error, vacío y guardado conservarán dimensiones para evitar layout shift.

La presentación final de la malla mantendrá las tarjetas de curso compactas y alineadas al inicio de cada período. La altura reservada de la columna se conservará para permitir nuevos cursos sin estirar artificialmente las tarjetas existentes. Las acciones frecuentes usarán Heroicons compactos con nombre accesible y tooltip.

Los documentos de curso podrán adjuntarse desde la creación o edición del curso. El almacenamiento usará el código del curso como base del nombre, convertirá a PDF cuando sea posible y ofrecerá un visor de solo lectura sin controles de edición.

## Risks / Trade-offs

- **[Riesgo]** Los conectores pueden producir ciclos o una malla ilegible. → Validar ciclos en servidor, ofrecer auto-layout y mostrar advertencias antes de guardar.
- **[Riesgo]** La metáfora visual puede excluir a usuarios de teclado o lectores de pantalla. → Mantener operaciones equivalentes en paneles y formularios accesibles.
- **[Riesgo]** Diferentes IES llaman distinto al documento de curso. → Guardar un tipo canónico y separar etiqueta institucional de la lógica.
- **[Riesgo]** Créditos distintos entre cursos compartidos y mallas. → Guardar créditos base en Configuración y créditos aplicables en la ubicación de la malla, con trazabilidad.
- **[Riesgo]** Mallas grandes pueden afectar rendimiento. → Carga por versión, minimapa opcional, virtualización y límites de conexiones visibles.

## Migration Plan

1. Crear modelos de malla, términos, ubicaciones y prerrequisitos sin tocar el catálogo maestro.
2. Crear modelos de documentos curriculares de curso, versiones, estados, etiquetas y auditoría.
3. Implementar servicios de alcance IES/programa y contrato de lectura para SyllabIA.
4. Construir primero el editor accesible de términos y cursos; después agregar canvas, arrastre y conectores.
5. Validar ciclos, créditos, versiones y aislamiento antes de habilitar publicación.
6. Si falla una migración, detener el despliegue y revertir únicamente las migraciones CurricIA, sin modificar catálogos oficiales ni datos de otros módulos.

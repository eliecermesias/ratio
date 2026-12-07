# Proposal

## Why

CurricIA debe concentrarse en el diseño curricular que las IES realizan sobre sus programas, sin duplicar la administración maestra de instituciones, facultades, programas, cursos, períodos o calendarios. El cambio anterior mezcló configuración académica, malla y documentos de curso; este replanteamiento separa responsabilidades y convierte la malla en el núcleo visual de CurricIA.

## What Changes

- Construir y versionar mallas curriculares por programa académico dentro de CurricIA.
- Organizar la malla por períodos curriculares configurables, llamados semestre, período, trimestre o año según la nomenclatura de la IES.
- Agregar cursos desde el catálogo de Configuración solicitando período curricular, créditos para la malla, tipo, posición y prerrequisitos.
- Permitir mallas visuales tipo canvas, inspiradas en Cisco Packet Tracer y Lucidchart, con nodos, arrastre y flechas de prerrequisitos.
- Mantener una presentación compacta de las tarjetas de curso, con acciones iconográficas accesibles y espacio disponible para seguir agregando cursos en cada período.
- Mantener visibles los períodos vacíos cuando existen saltos entre cursos, por ejemplo, del período 1 al 5.
- Tratar microcurrículo, programa analítico, plan de curso y plan de clase como nombres institucionales configurables de un único documento curricular de curso.
- Permitir adjuntar el documento de cada curso desde la creación y edición, conservarlo con el código del curso y ofrecer un visor de solo lectura.
- Crear múltiples documentos por curso y período académico, con estados, versiones, historial y archivado.
- Relacionar la malla y sus documentos con competencias, OA, RA, evidencias y marcos como ABET.
- Entregar a SyllabIA únicamente el contexto curricular autorizado y vigente.
- Mantener fuera de CurricIA la gestión de IES, facultades, programas maestros, cursos maestros, períodos académicos, calendarios, horarios y salones.
- Mantener fuera de v1 la importación de documentos con IA.

## Capabilities

### New Capabilities

- `curricular-map`: construcción, edición visual, versionamiento y trazabilidad de mallas curriculares por programa.
- `course-curricular-documents`: autoría, estados, versionamiento y archivo de microcurrículos/programas analíticos/planes de curso.
- `curricular-context-contract`: entrega segura del contexto curricular vigente a SyllabIA y futuros módulos consumidores.

### Modified Capabilities

- Ninguna. La configuración institucional existente se utiliza como catálogo de referencia y no se modifica en este cambio.

## Impact

- Nuevo esquema Prisma/PostgreSQL para mallas, períodos curriculares, posiciones de cursos, prerrequisitos, documentos de curso, versiones y auditoría.
- Nuevas rutas bajo `/curricia` para el canvas de malla, documentos de curso, trazabilidad y configuración propia de nomenclaturas.
- Integración de interacción drag-and-drop con alternativa accesible mediante controles de teclado y formularios.
- Contrato de lectura para SyllabIA filtrado por IES, programa, malla y documento vigente.
- UI responsive y consistente con el dashboard actual, con foco visible, zoom, estados vacíos y reducción de movimiento.

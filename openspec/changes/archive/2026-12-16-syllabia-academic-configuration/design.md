# Design

## Context

La propuesta extiende el contrato curricular que ya consume SyllabIA. Actualmente `CurricularReference` representa competencias, OA, RA y criterios de marco con un tipo limitado, mientras `SyllabiaCourseDefinition` conserva referencias por identificador y contenido editable en JSON. Las especificaciones existentes ya establecen que SyllabIA no debe copiar ni modificar la fuente curricular y que PlaneaIA/EvalIA consumen contratos autorizados.

El cambio requiere distinguir dos responsabilidades:

```text
Catálogo curricular
    Fuente institucional, programática o externa de PEO/OA/competencias/RA,
    organizada por programa y con columnas propias del programa analítico.

Configuración didáctica de SyllabIA
    Actividades, metodologías, evidencias y composición del syllabus.
```

## Goals / Non-Goals

**Goals:**

- Proveer una fuente versionada y con alcance para referencias curriculares.
- Representar marcos externos como ABET sin permitir modificaciones locales.
- Resolver la relación entre criterios externos, competencias, PEO y RA.
- Mantener el contenido didáctico y el catálogo de actividades bajo SyllabIA.
- Entregar contratos consumibles por PlaneaIA, EvalIA e ImpactIA.
- Preservar la trazabilidad histórica de syllabi y documentos publicados.

**Non-Goals:**

- Importar automáticamente ABET u otros marcos desde internet en esta entrega.
- Convertir SyllabIA en propietario de la malla o de las referencias curriculares institucionales.
- Gestionar grupos, docentes, sesiones, horarios, salones o calificaciones.
- Reemplazar el flujo de aprobación curricular de CurricIA.
- Crear un catálogo global de actividades que obligue a PlaneaIA o EvalIA a adoptar la misma interfaz.

## Decisions

### 1. Separar catálogo curricular de configuración didáctica

Las referencias curriculares serán un dominio reutilizable de la plataforma, presentado en Configuración académica y gobernado por responsabilidades curriculares. SyllabIA las consume y las compone en el syllabus, pero no es dueño de sus textos fuente.

El catálogo de actividades será propio de SyllabIA porque su significado inicial es didáctico y forma parte de la experiencia formativa del syllabus. Sus contratos podrán consumirse desde otros módulos sin mover la propiedad ni imponer su modelo de edición.

**Alternativa descartada:** guardar PEO, competencias, RA, criterios ABET y tipos de actividad directamente en el JSON de cada syllabus. Esto duplicaría datos, rompería la trazabilidad y permitiría versiones contradictorias entre cursos.

### 2. Modelar marcos externos con fuente y versión

Introducir una entidad de marco externo o equivalente que conserve:

```text
code
name
provider
version
sourceKind
sourceUri o evidence
status
immutable
```

`CurricularReference` se ampliará para registrar tipo, código externo, versión de referencia, origen, marco, alcance y estado. Los elementos ABET se cargarán mediante seed, importación controlada o administración técnica, pero nunca mediante edición institucional ordinaria.

**Alternativa descartada:** tratar ABET como una competencia institucional normal con una bandera visual. Una bandera no impediría mutaciones ni garantizaría la procedencia y versión del criterio.

### 3. Separar referencias de relaciones

La relación ABET → RA y otras relaciones PEO/competencia → RA se almacenarán como vínculos versionables, no como texto concatenado. El vínculo conservará tipo, autor, estado y versiones de origen/destino.

Esto permite mostrar:

```text
ABET SO-1 v2025
    ↓ satisface / se demuestra mediante
RA-03 v2
```

sin cambiar el criterio ABET ni convertir el RA en una copia del marco externo.

La modal de alineación curricular de SyllabIA —Competencias, CA, RA y relación— será editable para la configuración pedagógica del curso. Permitirá agregar, cambiar y eliminar relaciones Competencia/CA ↔ RA y seleccionar niveles I/R/A, guardando esas decisiones en la versión de la definición de SyllabIA. Los campos fuente de la competencia, CA, RA o ABET —código, texto, origen y versión— se mostrarán en solo lectura. Esta edición no modifica la referencia curricular ni una relación institucional global; únicamente define cómo contribuye el curso.

**Alternativa descartada:** permitir que SyllabIA edite el texto o la definición fuente de la competencia, CA, RA o ABET. Eso convertiría el syllabus en una segunda fuente de verdad curricular y rompería la trazabilidad.

### 4. Extender referencias sin romper consumidores existentes

La evolución de `CurricularReferenceType` debe conservar los valores actuales `COMPETENCY`, `OA`, `RA`, `EVIDENCE` y `FRAMEWORK_CRITERION`, agregando tipos o metadatos para PEO y otras distinciones requeridas. Los contratos `curricia-context.v1` y `syllabia-course-definition.v1` se mantendrán compatibles mediante campos opcionales o una nueva versión cuando la semántica cambie.

Los consumidores no recibirán modelos Prisma. Recibirán referencias normalizadas con:

```text
id
type
code
title
source
framework
version
status
immutable
relationships
```

Las referencias PEO conservarán además un `scopeLabel` opcional para el texto visible del alcance. `scope` seguirá siendo el valor normalizado usado por permisos y filtros; `scopeLabel` conservará expresiones como `Profesional integral`, `Liderazgo` o `Profesional Competente`. Así se pueden renderizar las tres columnas del documento USB sin perder la semántica técnica.

### 5. Representar la estructura del programa analítico

Cada programa resolverá sus referencias activas en grupos independientes:

```text
Programa
├── PEO: código + scopeLabel + texto
├── Competencias/CA: código + texto + origen + activo
└── RA: código + texto + origen + activo
```

La configuración académica de SyllabIA será un menú, no una única modal plana. PEO, competencias/CA y RA tendrán cada uno su `table-grid`; las referencias externas podrán activarse o desactivarse, pero sus textos, códigos, versión y origen permanecerán bloqueados. Las referencias propias podrán crearse, editarse y retirarse dentro del alcance autorizado.

La asociación de un curso se resolverá en otra modal. Esta modal recibirá el catálogo completo del programa, no solo las referencias previamente asociadas al documento fuente, y permitirá seleccionar competencias y RA, crear o eliminar pares Competencia/RA y asignar I/R/A por RA. Estas decisiones se guardan en el contenido versionado de SyllabIA y no cambian el catálogo global.

Los objetivos del curso se separan en `generalObjective` como texto enriquecido y `specificObjectives` como filas con texto, competencia, RA y relación seleccionada. Se conserva lectura de `objectives` legado y se migra progresivamente a la nueva estructura.

### 6. Catálogo de actividades con base y personalización institucional

Se creará un catálogo base con las actividades iniciales y una capa de configuración por IES. La IES podrá activar, desactivar o personalizar etiquetas y descripciones mediante una nueva versión, sin modificar el catálogo base ni los snapshots publicados.

La actividad concreta dentro de SyllabIA conservará el `activityTypeId`, la versión del tipo, descripción contextual, modalidad, dedicación, orden y relaciones con RA/evidencias. El contenido JSON actual puede mantenerse como compatibilidad durante la migración, pero las nuevas asociaciones deberán guardar identificadores versionados.

**Alternativa descartada:** colocar las actividades en Configuración global de RATIO como una taxonomía obligatoria para todos los módulos. La actividad didáctica pertenece inicialmente al diseño del syllabus; otros módulos la consumirán mediante contrato si la necesitan.

### 7. Propiedad y permisos

Las mutaciones del catálogo curricular requieren responsabilidad curricular y alcance sobre IES/programa. El menú académico de SyllabIA puede administrar referencias propias del programa cuando el usuario tiene ese permiso; los marcos externos solo admiten activación/desactivación local, nunca edición del texto fuente. Las mutaciones del catálogo de actividades requieren permiso de configuración de SyllabIA dentro de la IES. La edición de una definición de syllabus requiere permiso sobre el curso/programa.

La presencia de una `UserInstitution` o una asociación de programa no será suficiente. Cada lectura y mutación resolverá IES activa, responsabilidad, alcance, fuente, versión y permiso efectivo.

### 8. Snapshot al publicar

Al publicar un syllabus o documento, se fija la combinación de:

```text
referencia + versión
relación + versión
tipo de actividad + versión
actividad contextual
```

Los cambios futuros generan una nueva versión o marcan desactualización. No se actualizan silenciosamente los syllabi publicados.

### 9. Ubicación de la configuración en la interfaz

La interfaz se dividirá en dos áreas:

```text
Configuración académica
    Catálogo de PEO, OA, competencias, RA y marcos externos.

Configuración de SyllabIA
    Tipos de actividad, personalizaciones didácticas y políticas del syllabus.
```

Dentro de SyllabIA, el acceso al catálogo curricular se presentará como menú contextual con `PEO`, `Competencias/CA`, `RA` y `Actividades`. En la modal por curso, `Objetivos del curso` se dividirá visualmente en objetivo general y objetivos específicos; la tabla específica tendrá una columna de texto amplio y una columna de selección de relación Competencia/RA.

Los criterios ABET se mostrarán en Configuración académica como bloqueados y dentro de SyllabIA como referencias de solo lectura. La navegación debe seguir el contexto institucional y el alcance de la responsabilidad.

La interfaz de catálogos usará formularios con etiquetas visibles, ayuda persistente, errores junto al campo y resumen enfocable cuando existan varios errores. Las tablas de referencias y actividades tendrán una envoltura responsive o una presentación de tarjetas en pantallas estrechas; no se permitirá desbordamiento horizontal inesperado. Las acciones de icono tendrán nombre accesible, y los estados de marco externo, vigente, desactualizado y bloqueado se comunicarán con texto y no solo con color. La modal de alineación diferenciará visual y semánticamente los campos fuente bloqueados de las relaciones del curso editables, y explicará que editar la relación no cambia la referencia curricular. Las mutaciones usarán Server Actions, deshabilitarán el control durante el envío y mostrarán estado de éxito o error recuperable.

### 10. Migración de datos existentes

La migración clasificará los registros existentes de `CurricularReference` y las referencias en `SyllabiaCourseDefinition` antes de habilitar nuevas mutaciones:

1. Inferir tipo, programa, institución y origen cuando existan metadatos suficientes.
2. Marcar como `LEGACY_UNCLASSIFIED` lo que no pueda clasificarse sin inventar procedencia.
3. Resolver las referencias existentes por identificador y conservar su contenido histórico.
4. Crear tipos de actividad para actividades JSON reconocibles; mantener las no reconocidas como compatibilidad de solo lectura.
5. No sobrescribir documentos o syllabi publicados.
6. Importar los PEO USB por programa, conservando su descriptor visible de alcance y ocultar la sección cuando no existan PEO activos.

## Risks / Trade-offs

- **[Riesgo]** La jerarquía entre PEO, OA y RA puede variar por IES. → **Mitigación:** usar tipos y alcances configurables, exigir relaciones explícitas y no imponer una única nomenclatura visible.
- **[Riesgo]** Un marco ABET puede tener versiones o criterios con cambios normativos. → **Mitigación:** versionar el marco y sus elementos, conservar evidencia de origen y bloquear edición local.
- **[Riesgo]** El contenido JSON existente no contiene suficiente información para migración automática. → **Mitigación:** conservarlo como legado, marcar incertidumbre y exigir clasificación autorizada antes de reutilizarlo como fuente nueva.
- **[Riesgo]** Otros módulos dependan de nombres o tipos actuales. → **Mitigación:** versionar contratos y conservar aliases o campos de compatibilidad durante la transición.
- **[Riesgo]** Un catálogo de actividades personalizado cambie la interpretación de un syllabus publicado. → **Mitigación:** fijar versión y snapshot en publicación; no hacer updates retroactivos.
- **[Riesgo]** Una UI de configuración revele referencias de otra IES. → **Mitigación:** filtrar en servidor por contexto y probar APIs, descargas y navegación directa, no solo componentes visuales.

## Migration Plan

1. Implementar las entidades y enums del catálogo curricular, marcos, relaciones, tipos de actividad y snapshots.
2. Crear índices y restricciones de integridad para institución, programa, curso, versión y origen.
3. Adaptar los resolvers de `curricia-context.v1` y `syllabia-course-definition.v1` para incluir referencias y actividades autorizadas.
4. Migrar o clasificar referencias existentes y registrar las no clasificables como legado.
5. Cargar el catálogo inicial de actividades, el marco externo aprobado y los PEO USB por programa mediante mecanismos controlados.
6. Añadir el menú de configuración académica y sus `table-grid` independientes con mínimo privilegio.
7. Adaptar SyllabIA para mostrar PEO solo cuando existan, usar el catálogo completo del programa en la asociación por curso y mantener ABET en solo lectura.
8. Separar objetivo general y objetivos específicos del curso, migrando el contenido legado sin perderlo.
9. Adaptar actividades del syllabus para usar tipos y versiones, manteniendo lectura de contenido legado.
10. Añadir pruebas de aislamiento multi-IES, inmutabilidad externa, versionado, publicación y consumo downstream.
11. Publicar la nueva versión de contratos y habilitar gradualmente la escritura nueva.

Rollback: deshabilitar las nuevas pantallas y mutaciones, mantener los datos versionados y continuar resolviendo el contrato anterior para definiciones existentes. No borrar referencias, versiones ni snapshots durante rollback.

## Open Questions

- La fuente y versión exacta del catálogo ABET que se cargará debe definirse antes de la carga inicial, sin cambiar la estructura de inmutabilidad y versionado.

## Resolución de la fuente ABET — 2026-12-16

Para la carga inicial de programas de ingeniería se adopta el manifiesto `ABET-EAC-2026-2027`, basado en el documento oficial *Criteria for Accrediting Engineering Programs*, edición 2026–2027, efectivo para revisiones del ciclo 2026–2027. La identificación completa, URLs oficiales, alcance y política de inmutabilidad quedan documentados en `references/abet-manifest.md`.

Este manifiesto aplica únicamente a la Engineering Accreditation Commission (EAC). Los programas sujetos a CAC o ETAC deberán utilizar manifiestos independientes de su comisión y ciclo correspondiente.

## Registro de decisiones implementadas — 2026-12-16

Este registro conserva las decisiones de la conversación que completaron el diseño funcional y visual de SyllabIA:

- El catálogo didáctico se materializa como 28 estrategias de enseñanza y aprendizaje, agrupadas por categoría y con `baseCode`, código corto, nombre, mecánica de aplicación y competencia principal. El código corto se usa en controles compactos y `baseCode` permite conservar asociaciones estables entre versiones.
- La agenda usa multiselección con etiquetas de código corto. La explicación completa se presenta mediante ayuda contextual al pasar el mouse; en el documento HTML y en el PDF las estrategias se muestran con nombre completo en una lista no numerada.
- La agenda separa las horas de acompañamiento presencial y las horas de acompañamiento independiente, además de mantener los campos de estrategia, objetivos, relación C/RA y recursos.
- El visualizador de documento quedó reducido al visor PDF. El detalle estructurado no se muestra en esa modal; las tablas se generan dentro del PDF cuando el elemento está habilitado y configurado.
- La caracterización del curso se separó en una modal editable propia por tarjeta. En cada tarjeta los botones quedan ordenados: `Caracterización`, `Elementos`, `Ver documento`.
- Las referencias fuente y los marcos externos continúan protegidos; solo se editan las relaciones pedagógicas y el contenido propio del curso dentro del alcance autorizado.
- La verificación funcional más reciente ejecutó ESLint, TypeScript, pruebas de interfaz (36/36) y `git diff --check`. No había procesos `npm` activos al cerrar esta sesión.

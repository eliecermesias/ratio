# Design

## Context

El MVP ya tiene identidad autenticada, `UserInstitution`, `UserProgram`, `UserActiveContext`, catálogo oficial de instituciones/programas y mallas/documentos CurricIA. Las operaciones actuales y las especificaciones existentes todavía expresan parte del acceso mediante pertenencia o asociación. El cambio debe conservar el catálogo MEN/SNIES como fuente oficial, mantener la compatibilidad inicial con `AcademicProgramCatalogEntry` y establecer una frontera de autorización común para los módulos futuros.

La interfaz usa Next.js App Router con Server Components, Client Components, Server Actions y navegación dinámica. La revisión UI/UX de esta propuesta aplica dos controles críticos: la navegación contextual no sustituye la autorización de servidor, y cualquier destino no disponible debe explicar el motivo en lugar de desaparecer silenciosamente. Las acciones de Server Actions se tratarán como endpoints públicos: validación y autorización en el servidor.

## Goals / Non-Goals

**Goals:**

- Definir un resolvedor de contexto común: identidad → membresía → responsabilidad → alcance → permiso → recurso.
- Representar responsabilidades y asignaciones docentes con vigencia, pertenencia institucional y auditoría.
- Reforzar CurricIA como fuente curricular institucional y PlaneaIA como consumidor/asignador de docencia.
- Aplicar aislamiento y denegación por defecto a consultas, mutaciones, APIs, archivos, exportaciones y servicios de IA.
- Migrar las asociaciones actuales sin conceder capacidades nuevas accidentalmente y probar los escenarios multi-IES de la filosofía.
- Mantener una experiencia comprensible, accesible y responsive para estados permitido, solo lectura, no habilitado y rechazado.

**Non-Goals:**

- No reemplazar RBAC/permisos técnicos; la responsabilidad de dominio los contextualiza.
- No crear todavía una plataforma completa de administración de facultades, grupos, horarios, salones o todos los módulos académicos futuros.
- No convertir `AcademicProgramCatalogEntry` en una nueva entidad durante esta primera fase; la separación `InstitutionalProgram` queda como evolución posterior si aparece una necesidad funcional no cubierta.
- No habilitar acceso agregado multiinstitucional por defecto.
- No cambiar la nomenclatura institucional ni importar documentos curriculares con IA.

## Decisions

### 1. Contrato de autorización por solicitud

Se introducirá un único punto conceptual de autorización que reciba el actor, la institución activa, la acción y el recurso solicitado, y resuelva responsabilidad vigente, alcance, permisos técnicos y pertenencia del recurso. Las rutas y acciones no confiarán en un `institutionId` enviado por el cliente ni en la visibilidad de la UI.

Alternativas consideradas:

- **Autorización solo por `UserInstitution`/`UserProgram`:** se descarta porque no diferencia membresía de capacidad y permite elevación entre IES.
- **Roles globales únicos:** se descarta porque no expresan vigencia ni alcance por programa, curso o período.
- **Middleware único para toda autorización:** se descarta como solución completa porque recursos y mutaciones requieren validaciones de dominio; se usará una política común invocable desde páginas, acciones, APIs y servicios.

### 2. Responsabilidad como capa de dominio sobre permisos técnicos

Las responsabilidades (`DOCENTE`, `DIRECTOR_PROGRAMA`, etc.) serán catálogo de dominio. Cada asignación tendrá IES, tipo/referencia de alcance, vigencia, estado y asignador. El permiso efectivo será la intersección de responsabilidad, alcance, permiso técnico y pertenencia del recurso.

Alternativa considerada: hacer que cada responsabilidad sea directamente un rol global. Se descarta porque rompe el caso de una misma persona con funciones distintas en IES o programas diferentes.

### 3. Compatibilidad del programa operativo

La primera migración mantiene `AcademicProgramCatalogEntry` como identidad oficial y operativa de programa, pero toda malla, documento, asignación y responsabilidad validará la igualdad de IES entre programa y recurso. Se documenta la frontera para poder introducir `InstitutionalProgram` después sin asociar mallas a la selección personal.

Alternativa considerada: introducir `InstitutionalProgram` ahora. Se difiere porque amplía la migración y puede duplicar la semántica del catálogo antes de tener requisitos operativos institucionales concretos.

### 4. Asignación docente separada

`TeachingAssignment` será distinta de `ResponsibilityAssignment`: la primera responde dónde enseña una persona (programa, curso, grupo, período); la segunda responde qué responsabilidad y permisos tiene. Una asignación docente concede consulta operativa limitada, no gobierno curricular.

Alternativa considerada: reutilizar `UserProgram` con campos de curso/período. Se descarta porque mezcla selección personal, membresía y una relación temporal de docencia.

### 5. Contexto activo y cachés

El contexto activo seguirá siendo una selección de navegación, pero cualquier dato derivado se resolverá de nuevo en cada operación sensible. Cambiar de IES invalidará estado client-side, respuestas dependientes y permisos derivados; ningún identificador de URL o caché podrá saltarse la comprobación de servidor.

### 6. Navegación y accesibilidad contextual

La navegación mostrará capacidades efectivas y estados explicativos: disponible, solo lectura, pendiente de asignación o no disponible. Un destino no habilitado no se ocultará sin explicación cuando el usuario necesite entender cómo obtener acceso. Los controles tendrán nombre visible o accesible, foco visible, orden de teclado coherente, targets táctiles de al menos 44 px cuando corresponda, mensajes de error cercanos y alternativa de teclado para cualquier interacción de arrastre. La revisión responsive cubrirá 375 px y orientación horizontal, sin scroll horizontal; se respetará `prefers-reduced-motion`.

La UI usará enlaces internos de Next.js para navegación, pero cada Server Action validará entrada y autorización en el servidor. Se conservarán breadcrumbs en rutas profundas y foco en el contenido principal tras cambiar de ruta.

### 7. Auditoría y privacidad

Las decisiones de autorización y cambios de asignaciones escribirán eventos con actor, IES, responsabilidad, alcance, recurso, acción, resultado, timestamp y motivo seguro. Los mensajes al cliente no confirmarán existencia de recursos fuera de alcance. Prompts, documentos y salidas de IA se filtrarán por el mismo contexto y no mezclarán tenants.

## Risks / Trade-offs

- [Migración de asociaciones autodeclaradas] → Crear asignaciones iniciales conservadoras y no elevar permisos; dejar sin acceso privado a relaciones ambiguas hasta revisión autorizada.
- [Regresiones por rutas que consultan directamente Prisma] → Inventariar `UserInstitution`, `UserProgram` y `activeInstitutionId`, centralizar la política y añadir pruebas de bypass por URL, Server Action, API y archivo.
- [Fricción para usuarios que hoy esperan acceso automático] → Mostrar estados de acceso y acciones de recuperación en español, preservando consulta vigente solo cuando exista una asignación válida.
- [Complejidad de vigencia y concurrencia] → Validar fechas/estado dentro de la misma transacción de la mutación y resolver permisos contra datos actuales, no contra JWT enriquecido permanentemente.
- [Cachés o archivos filtrando datos] → Claves de caché incluirán IES, actor y alcance; la autorización se ejecutará antes de resolver descargas y exportaciones.
- [Navegación que oculte capacidades] → Aplicar los criterios UI/UX de estados explicativos, foco, teclado, contraste y responsive; probar también con lector de pantalla y movimiento reducido.

## Migration Plan

1. Inventariar rutas, acciones, consultas, archivos y servicios que usan membresías, selecciones o `activeInstitutionId` como autorización.
2. Añadir catálogos y entidades de responsabilidades, alcances y asignaciones docentes, con restricciones de pertenencia IES-programa y auditoría.
3. Implementar el resolvedor de contexto en modo diagnóstico para registrar decisiones actuales sin cambiar todavía el resultado.
4. Clasificar recursos globales, personales, institucionales, programáticos, curriculares y docentes; definir la política de cada acción.
5. Migrar vínculos existentes a membresías y crear solo asignaciones iniciales justificadas por datos confiables. Las relaciones sin evidencia quedan sin permiso privado.
6. Cambiar rutas y consumidores para denegar por defecto; aplicar la política a CurricIA, documentos, APIs, archivos, exportaciones y servicios de IA.
7. Activar navegación contextual, estados de acceso y pruebas UI/UX; verificar aislamiento con el escenario director en IES A/docente en IES B.
8. Ejecutar pruebas unitarias, integración, interfaz, seguridad y migración; revisar eventos de auditoría de permitidos y rechazados.

La reversión de despliegue conserva las tablas nuevas y sus auditorías, pero permite desactivar gradualmente el enforcement mediante una bandera operativa solo durante la migración. No se restaurará la autorización implícita como estado final; cualquier rollback de esquema se hará únicamente si no existen datos de asignaciones dependientes y se mantiene el catálogo oficial intacto.

## Open Questions

No quedan preguntas abiertas que cambien las especificaciones o la arquitectura propuesta. La eventual introducción de `InstitutionalProgram` es una evolución posterior explícitamente fuera de este cambio.

# RATIO-PLATFORM-PHILOSOPHY-001
# Cambio de Filosofía de Plataforma: Contexto Institucional, Responsabilidades y Alcance

## Proyecto

RATIO - Academic Intelligence Platform

## Código

RATIO-PLATFORM-PHILOSOPHY-001

## Versión

1.0

## Estado

Insumo para propuesta OpenSpec

## Tipo de cambio

Cambio transversal de arquitectura, seguridad, dominio, navegación y operación.

---

# 1. Resumen ejecutivo

RATIO debe dejar de tratar las instituciones asociadas a un usuario como una fuente implícita de permisos. La asociación identifica una relación posible con una institución, pero no concede acceso a su información privada ni a sus herramientas de gobierno académico.

La plataforma debe adoptar un modelo de autorización basado en:

```text
Identidad
    ↓
Membresía institucional
    ↓
Responsabilidad
    ↓
Alcance organizacional
    ↓
Permisos efectivos
```

La decisión central es:

> RATIO es una plataforma institucional gobernada por responsabilidades y alcances explícitos. Las capacidades del usuario no se derivan únicamente de sus instituciones asociadas, de su nombre, de su cargo declarado ni de la institución activa.

Este cambio afecta toda la plataforma, no únicamente CurricIA.

---

# 2. Problema actual

El modelo actual mezcla conceptos que deben separarse:

- catálogo personal de instituciones;
- membresía institucional;
- selección de programas;
- responsabilidad académica;
- asignación docente;
- autorización técnica;
- contexto activo de navegación.

En particular, un usuario asociado a varias universidades puede terminar viendo o modificando información curricular de más de una institución si el acceso se basa únicamente en `UserInstitution`, `UserProgram` o `institutionId`.

Esto es especialmente riesgoso para una persona que:

```text
Universidad A → Director de Programa
Universidad B → Docente
```

La responsabilidad de director en la Universidad A nunca debe elevar sus permisos en la Universidad B.

---

# 3. Filosofía adoptada

## 3.1 RATIO es institucional, no personal

Los datos académicos pertenecen a una institución y a sus unidades académicas. El usuario obtiene acceso a ellos mediante asignaciones explícitas.

El usuario no posee una malla curricular. Posee permisos temporales y delimitados sobre una malla institucional.

## 3.2 Las asociaciones no son permisos

```text
Institución asociada
    Permite identificar una relación o seleccionar un contexto.

Membresía institucional
    Representa pertenencia reconocida o habilitada.

Responsabilidad
    Expresa la función que desempeña la persona.

Alcance
    Indica sobre qué facultad, programa, curso, grupo o período aplica.

Permiso
    Determina qué acción puede ejecutar.
```

## 3.3 CurricIA es fuente institucional de verdad curricular

CurricIA no es un módulo disponible para cualquier usuario vinculado a una IES. Es el espacio institucional de autoría, revisión, aprobación, publicación y trazabilidad curricular.

Las mallas pertenecen al programa académico institucional. La asociación personal del usuario con una IES no debe crear, compartir ni autorizar una malla.

## 3.4 El docente consume; los responsables gobiernan

La edición y el diligenciamiento curricular corresponden a directores de programa, coordinadores curriculares, decanos y responsables superiores según el alcance asignado.

El docente consulta la información curricular vigente que necesita para planear y enseñar, principalmente desde PlaneaIA, SyllabIA y EvalIA. No puede editar ni aprobar la malla salvo que tenga una responsabilidad adicional explícita.

## 3.5 La autorización es de denegación por defecto

Si no existe una asignación vigente y verificable para la institución, el programa y la acción solicitada, el acceso debe ser rechazado.

La interfaz puede ocultar herramientas, pero la decisión final debe ejecutarse en el servidor y aplicarse igualmente a páginas, acciones, APIs, archivos, exportaciones, búsquedas y servicios de IA.

---

# 4. Modelo de dominio objetivo

```text
User
    ↓
UserInstitution
    ↓
ResponsibilityAssignment
    ↓
OrganizationalScope
    ↓
Permission
    ↓
Resource
```

## 4.1 Identidad

`User` representa la identidad única de la persona dentro de RATIO. La identidad no determina por sí sola sus responsabilidades institucionales.

## 4.2 Institución

`Institution` representa el tenant institucional. El catálogo oficial de instituciones debe permanecer separado de los datos operativos y privados de cada institución.

## 4.3 Programa académico

El programa oficial del catálogo identifica el programa ante fuentes externas como SNIES/MEN. La operación interna de RATIO debe poder distinguir entre:

- registro oficial del programa;
- programa institucional operativo;
- configuraciones, mallas y documentos propios de la institución.

## 4.4 Malla curricular

Una malla se asocia al programa académico institucional, no al usuario y no a su catálogo personal de IES.

```text
InstitutionalProgram
    └── CurriculumMap
        ├── CurriculumMapTerm
        ├── CurriculumMapCourse
        ├── CurriculumPrerequisite
        └── CourseCurricularDocument
```

Cuando se mantenga `AcademicProgramCatalogEntry` como entidad operativa, toda malla debe validar que:

```text
CurriculumMap.programId.institutionId == CurriculumMap.institutionId
```

## 4.5 Responsabilidad

La responsabilidad expresa una función académica o administrativa:

```text
DOCENTE
COORDINADOR_CURRICULAR
DIRECTOR_PROGRAMA
DECANO
VICERRECTOR_ACADEMICO
RECTOR
ADMINISTRADOR_CURRICULAR
```

Una responsabilidad debe tener institución, vigencia y alcance. No debe interpretarse como acceso global.

## 4.6 Alcance

El alcance puede corresponder a:

```text
Institución
Facultad
Programa
Curso
Grupo
Período académico
Documento
```

## 4.7 Asignación docente

La relación entre una persona y un programa no reemplaza la asignación docente. PlaneaIA debe poder representar que una persona fue asignada a un curso, grupo y período concreto.

```text
TeachingAssignment
    user
    institution
    program
    course
    group
    academic_period
    starts_at
    ends_at
    status
```

---

# 5. Política de CurricIA

## 5.1 Capacidades por responsabilidad

| Responsabilidad | Consulta | Crear/editar | Revisar | Aprobar/publicar |
|---|---:|---:|---:|---:|
| Docente | Limitada a información vigente autorizada | No | No | No |
| Coordinador curricular | Sí | Según programa asignado | Sí | Según delegación |
| Director de programa | Sí | Sí, en sus programas | Sí | Según política institucional |
| Decano | Sí, en su facultad | Según delegación | Sí | Sí, en su alcance |
| Vicerrector académico | Institucional | Según política institucional | Sí | Sí |
| Rector | Institucional | Según política institucional | Sí | Sí |
| Administrador curricular | Soporte operativo | Configuración autorizada | No necesariamente | No necesariamente |

## 5.2 Regla de separación entre CurricIA y PlaneaIA

```text
CurricIA
    Define la estructura y la verdad curricular.

PlaneaIA
    Usa esa estructura para asignar y organizar la docencia.

Docente
    Consume la estructura autorizada para planear, enseñar y evaluar.
```

Un director puede asignar un docente a un programa, curso, grupo y período únicamente dentro del alcance institucional que administra.

## 5.3 Privacidad entre instituciones

Para toda operación curricular deben cumplirse simultáneamente:

```text
usuario autenticado
institución activa autorizada
responsabilidad vigente
programa dentro del alcance
permiso para la acción
recurso perteneciente a la institución activa
```

Un usuario con vínculos en varias IES nunca debe recibir acceso cruzado automático. El acceso multiinstitucional, si se requiere para administración o análisis, debe ser una capacidad separada, explícita, auditable y restringida.

---

# 6. Impacto transversal en la plataforma

## Identidad y autenticación

- Mantener una identidad única, pero separar identidad de responsabilidades.
- Validar vigencia y origen de la membresía.
- No usar el correo, el cargo declarado ni la institución seleccionada como autorización suficiente.

## Contexto activo

El contexto activo debe representar, como mínimo:

```text
user
institution
responsibility
scope
```

El contexto debe validarse en cada petición sensible. Cambiar de institución debe invalidar cualquier permiso heredado del contexto anterior.

## Navegación

La navegación debe organizarse por responsabilidades y alcances, no solo por módulos. La visibilidad de una opción no reemplaza la autorización del backend.

## CurricIA

- Solo responsables con alcance curricular pueden diligenciar o modificar.
- Las mallas pertenecen a programas institucionales.
- Docentes acceden en modo consulta limitado cuando exista autorización.
- Las versiones, estados y documentos deben conservar trazabilidad.

## PlaneaIA

- Gestiona asignaciones de docentes a cursos, grupos y períodos.
- No puede modificar la estructura curricular fuente.
- Debe consumir únicamente mallas y documentos vigentes autorizados.

## SyllabIA, GeneraIA y EvalIA

- Deben operar sobre el contexto institucional y la asignación docente vigente.
- No deben mezclar prompts, documentos, cursos ni resultados entre instituciones.
- Las conexiones y salidas de IA deben conservar el alcance institucional de la solicitud.

## ImpactIA, GovernIA y ComplianceIA

- Deben aplicar alcances de institución, facultad y programa.
- Los reportes agregados multiinstitucionales requieren permisos específicos.
- Las exportaciones deben auditarse con institución, alcance, actor y motivo.

## APIs, archivos y almacenamiento

- Todas las rutas deben validar tenant, programa, responsabilidad y permiso.
- La ruta física de un archivo nunca debe ser suficiente para autorizar descarga.
- Los archivos deben resolver su propiedad desde el recurso curricular y su institución.

## Auditoría

Cada operación sensible debe registrar:

```text
actor
institución
responsabilidad
alcance
recurso
acción
resultado
timestamp
```

---

# 7. Cambios requeridos en el modelo actual

## 7.1 `UserInstitution`

Debe representar membresía o asociación institucional. No debe otorgar automáticamente permisos de CurricIA ni de otros módulos.

## 7.2 `UserProgram`

Debe aclararse si representa una selección personal, una membresía de programa o una autorización operativa. No deben mezclarse esos significados.

La selección personal de un programa no debe habilitar edición curricular.

## 7.3 Responsabilidades

Se requiere un catálogo de responsabilidades y una entidad de asignación con:

```text
user_id
institution_id
responsibility_id
scope_type
scope_id
starts_at
ends_at
status
assigned_by
```

## 7.4 Asignaciones docentes

Se requiere una entidad separada para asignar docentes a cursos, grupos y períodos. Esa asignación alimentará principalmente PlaneaIA y los módulos docentes.

## 7.5 Permisos

Los roles y permisos técnicos de RATIO deben mantenerse. Las responsabilidades son una capa de dominio y navegación; no reemplazan la autorización técnica.

---

# 8. Reglas de migración

1. Inventariar todas las rutas, acciones, APIs, consultas y descargas que usan `UserInstitution`, `UserProgram` o `activeInstitutionId`.
2. Clasificar cada recurso como global, personal, institucional, programático, curricular o docente.
3. Crear responsabilidades y asignaciones iniciales sin elevar permisos accidentalmente.
4. Migrar los accesos actuales a asignaciones explícitas por programa y alcance.
5. Establecer denegación por defecto para quien no tenga asignación vigente.
6. Mantener el catálogo oficial de instituciones y programas separado de los datos operativos.
7. Validar la consistencia entre programa, institución, malla, curso y documento.
8. Revisar y proteger archivos físicos y exportaciones.
9. Ejecutar pruebas de aislamiento con usuarios que pertenezcan a varias IES.
10. Auditar accesos permitidos y rechazados durante la migración.

---

# 9. Escenarios obligatorios de aceptación

## Escenario A: director y docente en instituciones distintas

```text
Usuario X
├── IES A: Director de Programa, Programa A
└── IES B: Docente, Curso B
```

Debe poder editar CurricIA únicamente en Programa A, consultar lo autorizado de Curso B y nunca ver borradores o datos privados de IES B fuera de su asignación docente.

## Escenario B: usuario asociado sin responsabilidad

Un usuario puede tener una institución asociada, pero no debe acceder a CurricIA privada mientras no tenga una responsabilidad y un alcance vigentes.

## Escenario C: docente asignado a un curso

El docente puede consultar la malla vigente y los documentos autorizados del curso asignado, pero no crear, editar, aprobar ni publicar una malla.

## Escenario D: director con dos programas

El director puede administrar únicamente los dos programas asignados. No adquiere acceso automático a los demás programas de la facultad o de la institución.

## Escenario E: cambio de contexto

Al cambiar de institución activa, se invalidan los permisos y recursos cargados del contexto anterior. Ninguna URL, identificador o respuesta cacheada permite continuar operando sobre la institución anterior sin una autorización válida.

## Escenario F: acceso directo a API o archivo

Una llamada directa a una API, una descarga o una URL de archivo debe aplicar las mismas reglas que la interfaz.

---

# 10. Límites del cambio

Este cambio no implica que todos los módulos deban convertirse en un sistema de roles idéntico. Cada módulo puede definir capacidades específicas, pero todos deben respetar el contrato común de:

```text
identidad + institución + responsabilidad + alcance + permiso
```

Tampoco implica eliminar los roles y permisos técnicos existentes. Implica evitar que sean utilizados sin el contexto institucional y organizacional correspondiente.

---

# 11. Insumo para OpenSpec

La propuesta OpenSpec derivada de este documento debe tratarse como un cambio transversal, posiblemente dividido en especificaciones coordinadas para:

- modelo de identidad y contexto;
- membresías, responsabilidades y alcances;
- autorización y aislamiento multi-tenant;
- gobierno curricular de CurricIA;
- asignaciones docentes de PlaneaIA;
- navegación contextual;
- protección de APIs, archivos y servicios de IA;
- auditoría, migración y pruebas de seguridad.

La propuesta no debe limitarse a agregar permisos a CurricIA. Debe definir el contrato de contexto que utilizará toda la plataforma.

---

# 12. Decisión pendiente para la propuesta

OpenSpec debe resolver explícitamente si el programa operativo se modelará como una nueva entidad `InstitutionalProgram` enlazada al catálogo oficial o si `AcademicProgramCatalogEntry` seguirá siendo la entidad operativa. En ambos casos, la malla debe pertenecer al programa y nunca al catálogo personal del usuario.


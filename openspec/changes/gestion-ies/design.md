# Diseño

## Contexto

Véase `proposal.md` para la motivación. El sistema actual solo persiste usuarios y entidades de Auth.js; todavía no existen multi-tenancy, roles, permisos, auditoría, correo transaccional ni ejecución programada. La IES será la raíz futura del tenant, pero este cambio debe introducir el catálogo oficial y el contexto personal del docente sin afirmar que el aprovisionamiento institucional ya existe.

El MEN ofrece consultas públicas y conjuntos estructurados de instituciones y programas. La publicación y frecuencia pueden variar entre fuentes, por lo que la integración debe desacoplar la obtención, validar completitud y conservar procedencia. La acreditación institucional es temporal y se otorga mediante resolución del MEN previo concepto del CNA; debe conservar historial y no reducirse a un booleano.

## Objetivos / No objetivos

**Objetivos:**

- Incorporar un módulo administrativo aislado para mantener el catálogo maestro.
- Preservar identificadores oficiales, programas, jerarquía de sedes, procedencia de datos e historial de acreditación.
- Sincronizar el catálogo semestralmente y bajo demanda sin destruir la última copia válida.
- Permitir onboarding autodeclarado, multi-IES y multi-programa para docentes.
- Establecer una institución activa segura como contexto de las operaciones académicas.
- Gestionar y notificar reportes de programas faltantes hasta su resolución.
- Crear una base mínima y reutilizable de permisos globales y auditoría para proteger el módulo.
- Hacer que las mutaciones sean validadas, concurrentemente seguras y recuperables.

**No objetivos:**

- Crear automáticamente membresías, dominios, configuraciones o datos iniciales de un tenant.
- Verificar contratos laborales o exigir aprobación institucional para los vínculos autodeclarados.
- Implementar el RBAC/ABAC institucional completo; solo se añade autorización global y el rol personal inicial `DOCENTE`.
- Permitir que docentes creen o alteren registros oficiales de IES o programas.
- Gestionar cursos, estructuras internas, registros calificados o acreditaciones de programa más allá de los campos publicados por la fuente.

## Decisiones

### 1. Separar catálogo maestro, disponibilidad y futura operación del tenant

`Institution` será la entidad canónica del catálogo. Tendrá un `officialStatus` informado por la fuente, un `isEnabled` que controla su disponibilidad en RATIO y, en el futuro, una relación separada con la configuración del tenant operativo. Desactivar el registro cambia `isEnabled`; no modifica el dato oficial ni elimina filas.

Esta separación evita interpretar una decisión operativa de RATIO como un cambio del MEN. Se descarta usar un solo campo `status`, porque mezclaría dos ciclos de vida y dificultaría futuras sincronizaciones.

### 2. Modelar los datos oficiales de la IES de forma explícita

`Institution` almacenará, como mínimo:

- identidad: `id`, `sniesCode`, `nit`, `nitCheckDigit`, `officialName`, `shortName`;
- clasificación: `campusType`, `sector`, `academicCharacter`, `legalNature`, `officialStatus`;
- jerarquía: `parentInstitutionId` autorreferenciada;
- domicilio: `countryCode`, `departmentCode`, `departmentName`, `municipalityCode`, `municipalityName`, `address`;
- contacto y acto oficial: `websiteUrl`, `legalActType`, `legalActNumber`, `legalActDate`;
- procedencia: `sourceKind`, `sourceRecordId`, `sourceUpdatedAt`, `lastSyncedAt`, `sourceHash`, `verificationEvidence`;
- control: `isEnabled`, `version`, `createdById`, `createdAt`, `updatedById`, `updatedAt`.

Los códigos se guardarán como texto para conservar ceros iniciales. El NIT se almacenará normalizado sin separadores y con el dígito de verificación separado, pero no tendrá restricción única global: el conjunto oficial registra el mismo NIT para sedes principal y seccionales de una persona jurídica. Se conservará un índice no único para búsqueda y la identidad de cada sede se basará en el código SNIES. La validación rechazará conflictos entre instituciones principales no relacionadas y permitirá coincidencias explicadas por jerarquía institucional. Los valores controlados se representarán como enums en la capa de dominio y restricciones equivalentes en persistencia. Los códigos DANE de departamento y municipio se conservarán cuando estén disponibles; los nombres permiten mostrar registros y soportar una futura carga de catálogos territoriales.

Se descarta guardar todos los datos en JSON: facilitaría cambios de forma, pero debilitaría unicidad, filtros, validación y evolución de esquema.

### 3. Conservar acreditaciones como historial relacionado

`InstitutionalAccreditation` pertenecerá a una `Institution` y contendrá `accreditationType`, `status`, lugares cubiertos, `resolutionNumber`, fechas de expedición, inicio y vencimiento, años de vigencia, observaciones, versión y metadatos de auditoría. Los lugares cubiertos se almacenarán en una tabla hija para poder validarlos y consultarlos sin depender de texto libre.

La vigencia visible se calculará con la fecha de vencimiento y el estado administrativo del registro. No se sobrescribirá una resolución anterior al renovar una acreditación. Se descarta el booleano `isAccredited`, porque perdería resolución, alcance territorial, temporalidad e historial.

### 4. Adoptar desactivación recuperable y control de concurrencia optimista

El CRUD no expondrá borrado físico. Las instituciones y acreditaciones conservarán su historial; la desactivación se representará con indicadores de disponibilidad/estado y datos de quién y cuándo realizó el cambio. Cada agregado editable tendrá un entero `version`; las actualizaciones condicionarán por `id + version` e incrementarán la versión en la misma operación.

Esto evita pérdida silenciosa de cambios entre administradores. Se descarta el bloqueo pesimista porque aumentaría complejidad y mantendría transacciones abiertas durante la edición de formularios.

### 5. Introducir permisos globales mínimos y explícitos

El catálogo estará disponible para usuarios autenticados. Se añadirán permisos globales `catalog.sync`, `institutions.manage`, `programs.manage` y `catalog.requests.manage`; la autorización se resolverá en servidor antes de mutar datos. La asignación se modelará mediante rol global y relación usuario-rol para poder crecer sin añadir booleanos a `User` por cada módulo.

La primera asignación de superadministrador será un procedimiento operativo mediante semilla o comando controlado y documentado, no un formulario público. Se descarta `User.isAdmin`, porque no expresa mínimo privilegio ni escala a nuevos permisos.

### 6. Centralizar validación y casos de uso en el servidor

Las rutas de onboarding y `/admin/instituciones` usarán Server Components para consultas y Server Actions para mutaciones. Un módulo de dominio/aplicación concentrará normalización, validaciones, autorización y transacciones, de modo que no queden reglas críticas únicamente en componentes React.

Las acciones devolverán estados de error de campo en español y revalidarán las vistas afectadas tras una operación exitosa. Las restricciones únicas de la base de datos serán la última línea de defensa frente a carreras, aunque la aplicación también comprobará conflictos para ofrecer mensajes claros.

### 7. Auditar en el mismo límite transaccional de las mutaciones

`AuditEvent` registrará actor, acción, tipo e identificador del recurso, resultado, fecha, institución afectada y cambios relevantes en JSON saneado. Las mutaciones y su evento exitoso se escribirán en una transacción; si la auditoría falla, la mutación no se confirmará. Los rechazos de autorización y errores se registrarán fuera de la transacción fallida con un conjunto mínimo de datos.

Las consultas de detalle también generarán eventos de acceso. No se almacenarán credenciales, tokens ni contenido innecesario. Se descarta depender solo de logs de aplicación, porque no ofrecen una bitácora de negocio consultable y consistente.

### 8. Consultas paginadas e indexadas desde el inicio

Los listados de IES y programas se paginarán en servidor con orden estable. Se crearán índices para nombres normalizados, códigos SNIES, NIT, estado, disponibilidad, sector, carácter, institución, modalidad, ubicación y vencimiento de acreditación. La búsqueda inicial usará coincidencia insensible a mayúsculas y contención soportada por PostgreSQL; no se incorpora un motor externo.

Esta solución es suficiente para un catálogo nacional de IES y mantiene bajo el costo operativo. Si la medición posterior muestra consultas lentas, se podrá añadir trigramas o búsqueda especializada sin cambiar el contrato funcional.

### 9. Modelar programas oficiales sin confundirlos con programas operativos internos

`AcademicProgramCatalogEntry` pertenecerá a una `Institution` y conservará código SNIES, registro único, nombre, estado, niveles, modalidad, reconocimiento MEN, clasificación CINE y metadatos de procedencia. `ProgramOfferingLocation` representará los lugares de oferta para no duplicar el programa por cada municipio.

Este catálogo es referencia oficial. La futura entidad operativa de programa de RATIO podrá enlazarlo y añadir facultad, responsables, nomenclatura y configuración interna sin modificar el registro sincronizado.

### 10. Representar la selección docente como vínculos personales

`UserInstitution` relacionará usuario e IES con `role=DOCENTE`, `origin=SELF_DECLARED`, vigencia y estado. `UserProgram` relacionará ese vínculo con programas pertenecientes a la misma IES. No habrá aprobación en esta fase.

La institución activa se persistirá en un contexto de usuario y también se incluirá en la sesión cuando corresponda. Cada operación volverá a validar en servidor que la relación continúa activa; confiar solo en el JWT permitiría usar una afiliación eliminada hasta que expire el token.

La selección concede acceso al espacio propio del docente, no a recursos de terceros. Los recursos académicos futuros deberán llevar `institution_id`, `created_by` y controles explícitos de compartición.

Desactivar afecta únicamente el estado de las relaciones personales `UserInstitution` y `UserProgram`; nunca modifica `Institution` ni `AcademicProgramCatalogEntry`. Desactivar una o varias IES propaga el estado inactivo a todos sus vínculos de programa y registra cuáles quedaron inactivos por cascada. Los programas permanecen relacionados con su IES original y nunca se reasignan a otra IES. Reactivar una o varias IES restaura todos los programas que seguían vinculados a cada una al momento de desactivarla, incluidos los que ya estaban inactivos; solo las asociaciones que no estaban vinculadas a esas IES quedan fuera de la restauración. La interfaz permite desactivar programas filtrados en bloque y reactivar o eliminar en bloque IES y programas desde la lista colapsable.

Las relaciones personales desactivadas quedan fuera de `Mis instituciones` activas y se muestran en un panel colapsable con acciones de reactivación y eliminación permanente. Eliminar una asociación personal de IES también elimina todos los vínculos personales a sus programas y los datos académicos creados por ese docente para esa IES; eliminar un programa borra los datos académicos propios de ese programa. El catálogo oficial MEN/SNIES permanece intacto. Cada módulo actual o futuro registrará un handler con consultas de existencia y borrado transaccional, acotado por `created_by`, IES y programa, para que la eliminación permanente alcance las entidades que añada en el futuro. La eliminación de una IES exige que esté desactivada; eliminar un programa requiere una IES activa y el programa desactivado individualmente. Si se desactiva la IES activa y quedan otras con programas activos, el docente elige el siguiente contexto; si no queda ninguna, se limpia el contexto y se vuelve al onboarding.

Las acciones de desactivar, reactivar y eliminar usan SweetAlert2 en la capa de interfaz para mostrar una confirmación con el nombre del elemento y sus efectos. La confirmación de desactivación indica que los programas permanecen bajo su IES sin reasignarse. La eliminación permanente advierte que borra los datos académicos propios y conserva el catálogo maestro. Cancelar no invoca la mutación. El aviso de éxito solo aparece después de que el servidor confirma la operación; los errores se presentan en español sin exponer detalles internos. SweetAlert2 no contiene reglas de autorización ni de persistencia, que permanecen en el servidor.

### 11. Usar un adaptador de fuente y una etapa de conciliación

La primera integración consumirá conjuntos estructurados oficiales disponibles mediante API o descarga, priorizando Datos Abiertos del Gobierno/MEN. No se automatizará raspado de la interfaz HECAA. Una interfaz `CatalogSource` devolverá metadatos de versión y colecciones normalizadas de instituciones y programas, permitiendo reemplazar la fuente sin cambiar los casos de uso.

Cada corrida descargará a un área temporal, validará esquema, completitud, duplicados y relaciones, calculará una huella y comparará con el catálogo vigente. Solo una fuente válida llegará a la transacción de aplicación. Los registros ausentes se marcarán para revisión o inactivación; nunca se borrarán automáticamente.

`CatalogSyncRun` y `CatalogSyncIssue` conservarán solicitante, origen, versión, huella, conteos, errores y tiempos. Una corrida idéntica será un no-op auditable.

### 12. Programar enero y julio mediante el mismo caso de uso manual

La configuración guardará dos fechas anuales, inicialmente en enero y julio. Un programador de la plataforma invocará un endpoint interno o comando protegido; la ejecución manual de la consola administrativa llamará al mismo servicio. Un candado en base de datos impedirá dos corridas simultáneas para el mismo origen.

El proceso será reintentable y no dependerá de un temporizador residente dentro del proceso Next.js. Esta decisión evita perder ejecuciones por reinicios o escalado horizontal.

### 13. Gestionar programas faltantes como solicitudes auditables

`CatalogMissingProgramRequest` guardará usuario, IES, nombre, código SNIES opcional, ubicación, comentario, estado, asignado, respuesta y fechas. El docente no podrá convertirla en programa.

Al crear o resolver una solicitud se generará una notificación persistente y un mensaje por un adaptador de correo. La escritura de la solicitud no dependerá del éxito del correo: los intentos se registrarán en una cola transaccional/outbox y podrán reintentarse.

El superadministrador podrá resolver asociando un programa existente, ejecutando la sincronización o creando una excepción `MANUAL_VERIFIED` con evidencia. Si el registro aparece luego en la fuente, se conciliará conservando solicitudes y vínculos.

### 14. Definir precedencia y conciliación de procedencia

Los registros `OFFICIAL_SYNC` reciben actualizaciones de la fuente. Una corrección local no sobrescribirá el valor oficial: se representará como excepción explícita y auditable. Los registros `MANUAL_VERIFIED` requieren evidencia y pueden enlazarse a una identidad oficial posterior.

La conciliación conservará identificadores internos estables para que una fusión no rompa `UserProgram` ni recursos futuros. Los conflictos no resolubles se enviarán a revisión humana en vez de elegir silenciosamente un valor.

### 15. Integrar Instituciones en la navegación principal

El enlace existente `Institución` del menú lateral se convertirá en `Instituciones` y navegará a `/instituciones`. Esa sección será la entrada docente a sus IES, programas, institución activa y reportes de faltantes. El enrutador determinará el estado activo para `/instituciones` y sus rutas hijas; la navegación responsive ofrecerá el mismo destino y nombre accesible.

Si el onboarding está incompleto, el enlace mostrará un indicador no dependiente únicamente del color y la página priorizará el flujo de selección. Los docentes no verán controles administrativos. Un usuario con permisos globales verá dentro de la sección un acceso secundario protegido hacia sincronización, excepciones e informes, sin convertir el menú lateral en una autorización de seguridad.

### 16. Confirmar operaciones personales con SweetAlert2

La interfaz de `Mis instituciones` usará SweetAlert2 para confirmar desasociaciones, archivos y reactivaciones y para comunicar resultados después de la respuesta del servidor. Los diálogos presentarán el nombre de la IES o programa y el efecto correspondiente, con acciones explícitas para confirmar o cancelar. La cancelación no enviará la acción del servidor. Las verificaciones de pertenencia, dependencias académicas y cambios de contexto se ejecutarán siempre en servidor; la librería no será una barrera de autorización.

### 17. Reutilizar controles visuales entre módulos

Los controles de selección y menús de acciones de fila se implementan como componentes compartidos en `src/components`: `CheckControl`, `RadioControl` y `ActionMenu`. Los módulos les entregan los textos accesibles, iconos, estados y callbacks propios; las reglas de negocio, autorizaciones y confirmaciones permanecen en el módulo o servidor correspondiente.

`ActionMenu` presenta las acciones como un desplegable con texto e iconos, permite clasificar acciones de advertencia o eliminación y personalizar el texto de su botón. El panel se posiciona por encima de las filas y del contenido siguiente sin modificar la altura de la fila. Los controles de selección conservan un input nativo accesible, un indicador visual personalizado, etiqueta accesible y foco visible por teclado. Los iconos decorativos no sustituyen el nombre textual de una acción.

Los próximos módulos deben importar estos componentes en vez de duplicar controles equivalentes. Antes de añadir un componente compartido nuevo, comprobar si uno existente puede cubrir la necesidad mediante props; mantener en cada módulo sus etiquetas, datos y handlers específicos.

## Riesgos / Compensaciones

- [Los catálogos oficiales cambian con el tiempo] → Encapsular valores controlados, documentar su fuente y permitir migraciones explícitas sin aceptar texto arbitrario.
- [La fuente estructurada puede estar atrasada frente a HECAA] → Mostrar fecha de fuente, alertar antigüedad y permitir solicitudes y excepciones manuales verificadas.
- [Una sincronización incompleta podría inactivar registros válidos] → Exigir controles de completitud y enviar ausencias a revisión antes de aplicar inactivaciones masivas.
- [Dos ejecuciones simultáneas podrían competir] → Usar candado persistente, idempotencia y clave única de corrida.
- [Una jerarquía autorreferenciada puede crear ciclos] → Validar ascendencia en servidor y reforzar las operaciones dentro de una transacción.
- [La auditoría con valores anteriores y posteriores puede crecer] → Guardar solo campos relevantes, indexar metadatos y definir posteriormente una política de retención.
- [El RBAC global mínimo puede solaparse con el RBAC institucional futuro] → Mantener roles globales separados de las futuras membresías por institución y reutilizar un servicio común de autorización.
- [Nombres territoriales y códigos pueden divergir] → Tratar los códigos como referencia cuando existan y conservar el nombre reportado para trazabilidad.
- [La autodeclaración puede sugerir autoridad que el usuario no posee] → Limitarla al espacio personal con rol docente y no conceder acceso compartido o administrativo.
- [El correo puede fallar] → Persistir eventos en outbox, reintentar y mostrar el estado de notificación al superadministrador.

## Plan de migración

1. Añadir las tablas, enums, restricciones e índices sin modificar los datos actuales de Auth.js.
2. Crear permisos globales, rol de superadministración y configuración semestral mediante una semilla idempotente.
3. Asignar explícitamente el rol al administrador inicial y configurar el transporte de correo y el invocador programado.
4. Ejecutar una sincronización inicial validada de IES y programas, revisar sus inconsistencias y conservar el informe de carga.
5. Habilitar onboarding y exigir una IES y un programa a los docentes antes de los módulos académicos.
6. Habilitar el selector de contexto y el reporte de programas faltantes.
7. Verificar sincronización automática/manual, conciliación, vínculos, aislamiento, correo, acreditaciones, permisos y auditoría antes de producción.

Para reversión, se oculta primero la ruta y se revoca el acceso. Mientras los modelos aún no sean referenciados por otros dominios, la migración puede revertirse conservando previamente una exportación del catálogo y la auditoría; una vez existan relaciones de tenant, las tablas no deberán eliminarse y la reversión será solo de aplicación.

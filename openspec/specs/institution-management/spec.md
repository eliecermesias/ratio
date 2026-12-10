# institution-management Specification

## Purpose

Permitir que RATIO mantenga un catálogo maestro confiable y auditable de las Instituciones de Educación Superior, sus datos oficiales y su acreditación institucional en Colombia.

## Requirements

### Requirement: Controles accesibles de selección y acciones de fila
El sistema MUST presentar los controles de selección y las acciones de cada fila con nombres comprensibles, estado visible y soporte de teclado. Al abrir el menú de acciones de una fila, el menú MUST superponerse al contenido contiguo sin cambiar la altura de la fila ni desplazar las filas siguientes.

#### Scenario: Selección accesible de una institución
- **WHEN** el docente navega con teclado a una casilla o selector de contexto
- **THEN** el sistema expone una etiqueta accesible, muestra el estado seleccionado y mantiene un indicador de foco visible

#### Scenario: Abrir acciones de una fila
- **WHEN** el docente abre el menú de acciones de una IES
- **THEN** el menú presenta acciones identificadas por texto y se superpone a las filas siguientes sin expandir la fila

#### Scenario: Ejecutar una acción desde el menú
- **WHEN** el docente activa una acción disponible del menú
- **THEN** el sistema ejecuta la operación correspondiente a esa fila y cierra el menú

### Requirement: Búsqueda paginada de sedes institucionales
El sistema MUST mantener el autocompletado de IES separado de la lista de sedes. La lista MUST permanecer oculta mientras la búsqueda esté vacía, mostrar ciudad, departamento, tipo de sede y SNIES por resultado, iniciar con 10 filas por página y permitir cambiar la cantidad de filas. La búsqueda MUST conservar el nombre de la IES como texto de autocompletado, incluso cuando muestra varias sedes de esa institución.

#### Scenario: Búsqueda vacía
- **WHEN** el campo de autocompletado no contiene texto
- **THEN** el sistema oculta el grid de sedes y muestra una indicación para iniciar la búsqueda

#### Scenario: Búsqueda con varias sedes
- **WHEN** el docente escribe o selecciona una IES con más de una sede
- **THEN** el sistema muestra cada sede coincidente con su ciudad y tipo, mantiene visible el nombre de la IES y pagina los resultados en grupos de 10 por defecto

#### Scenario: Limpiar búsqueda
- **WHEN** el docente borra completamente el texto de búsqueda
- **THEN** el grid de resultados vuelve a ocultarse

#### Scenario: Guardar catálogo personal
- **WHEN** el docente agrega o retira IES y guarda los cambios
- **THEN** el sistema limpia el autocompletado y vuelve a la primera página de resultados

### Requirement: Gestión contextual de programas académicos
El sistema MUST mostrar las IES personales en una tabla distinta de los resultados del catálogo. La tabla de catálogo MUST omitir una columna de programas; la tabla personal MUST permitir elegir un único contexto activo y abrir las acciones de programas de cada IES. Los programas MUST poder consultarse en una modal paginada y seleccionarse en una modal con búsqueda por nombre y filtro por ciudad.

#### Scenario: Consultar programas asociados
- **WHEN** el docente abre la acción para ver programas de una IES
- **THEN** el sistema muestra en una modal los programas vinculados a esa IES y un paginador de 10 filas por defecto, sin controles de búsqueda ni filtro

#### Scenario: Seleccionar programas
- **WHEN** el docente abre la acción para seleccionar programas
- **THEN** el sistema muestra una modal con la tabla paginada, autocompletado por nombre y filtro por ciudad, y guarda los cambios solo cuando el docente los confirma

#### Scenario: Reportar un programa no encontrado
- **WHEN** el docente elige la opción de reportar un programa faltante
- **THEN** el sistema abre el formulario de solicitud en una ventana modal y no crea un registro provisional

### Requirement: Acceso a módulos tras configurar el perfil académico
El sistema MUST mostrar accesos de trabajo académico según las capacidades efectivas del contexto institucional, no únicamente porque existan IES y programas asociados.

#### Scenario: Perfil con responsabilidad vigente
- **WHEN** el docente abre el dashboard y tiene una membresía activa, un programa asociado y una responsabilidad o asignación docente vigente
- **THEN** el sistema presenta únicamente los módulos y acciones compatibles con ese alcance

#### Scenario: Perfil sin responsabilidad
- **WHEN** una persona tiene IES y programas asociados pero no una responsabilidad ni asignación vigente
- **THEN** el sistema no muestra accesos privados de autoría o gobierno curricular y orienta a completar la habilitación institucional correspondiente

#### Scenario: Perfil académico configurado
- **WHEN** el docente abre el dashboard y tiene una IES y programas asociados activos
- **THEN** el sistema presenta accesos enlazados a los submódulos académicos disponibles, limitados por sus capacidades efectivas

#### Scenario: Perfil académico sin configurar
- **WHEN** el docente abre el dashboard sin una configuración válida de IES y programas
- **THEN** el sistema dirige su atención a completar la configuración institucional antes de mostrar accesos de trabajo académico

### Requirement: Acceso diferenciado al catálogo oficial
El sistema MUST permitir a usuarios autenticados consultar el catálogo oficial y MUST limitar su sincronización, corrección y administración a usuarios con permisos globales específicos.

#### Scenario: Docente consulta el catálogo
- **WHEN** un docente autenticado abre el selector de vinculación
- **THEN** el sistema muestra las IES oficiales y sus programas sin habilitar controles administrativos

#### Scenario: Docente intenta modificar el catálogo
- **WHEN** un docente sin permiso global intenta sincronizar, crear o modificar un registro oficial
- **THEN** el sistema rechaza la solicitud sin ejecutar cambios

#### Scenario: Superadministrador gestiona el catálogo
- **WHEN** un usuario con el permiso global correspondiente abre la sección administrativa
- **THEN** el sistema muestra los controles autorizados de sincronización, revisión y corrección

#### Scenario: Usuario anónimo intenta consultar
- **WHEN** una persona no autenticada solicita el catálogo o una operación administrativa
- **THEN** el sistema exige autenticación sin revelar datos internos ni ejecutar cambios

### Requirement: Consulta, búsqueda y filtrado de instituciones
El sistema MUST presentar un listado paginado y permitir buscar por nombre, nombre corto, código SNIES o NIT, y filtrar por estado oficial, disponibilidad en RATIO, sector, carácter académico, ubicación y acreditación institucional.

#### Scenario: Búsqueda por identificador oficial
- **WHEN** un usuario autorizado busca un código SNIES o NIT existente
- **THEN** el sistema muestra la institución correspondiente con sus datos resumidos

#### Scenario: Aplicación combinada de filtros
- **WHEN** un usuario autorizado selecciona varios filtros del catálogo
- **THEN** el sistema muestra únicamente las instituciones que cumplen todos los criterios y conserva la paginación

#### Scenario: Consulta sin resultados
- **WHEN** la búsqueda o los filtros no coinciden con ninguna institución
- **THEN** el sistema muestra un estado vacío y permite limpiar los criterios

### Requirement: Catálogo oficial de programas académicos
El sistema MUST conservar por programa su IES y sede, código SNIES, registro único, nombre, estado, niveles, modalidad, reconocimiento MEN, clasificación CINE, lugares de oferta y procedencia oficial disponible.

#### Scenario: Consulta de programas por IES
- **WHEN** un usuario autenticado selecciona una institución del catálogo
- **THEN** el sistema muestra los programas asociados a esa IES que están disponibles en RATIO

#### Scenario: Programa con varias ubicaciones de oferta
- **WHEN** la fuente oficial publica un programa en más de un lugar de oferta
- **THEN** el sistema conserva y muestra cada ubicación sin duplicar la identidad oficial del programa

#### Scenario: Programa oficial inactivo
- **WHEN** un programa está marcado como inactivo en la fuente oficial
- **THEN** el sistema conserva su historial, lo identifica como inactivo y no lo ofrece como nueva selección docente

### Requirement: Consulta del detalle de una IES
El sistema MUST mostrar el perfil completo de una institución, incluida su identificación, clasificación, ubicación, acto oficial, relación con una IES padre, disponibilidad, programas e historial de acreditación institucional.

#### Scenario: Consulta de una institución existente
- **WHEN** un usuario autorizado abre una institución del catálogo
- **THEN** el sistema muestra sus datos vigentes y todas sus acreditaciones institucionales ordenadas de la más reciente a la más antigua

#### Scenario: Institución inexistente
- **WHEN** un usuario autorizado solicita el detalle de un identificador que no existe
- **THEN** el sistema informa que la institución no fue encontrada sin mostrar información de otra IES

### Requirement: Creación administrativa de una institución verificada
El sistema MUST permitir a un superadministrador crear una excepción institucional solo después de validarla y registrar código SNIES, NIT, nombre, sede, sector, carácter, naturaleza, estado, ubicación, acto oficial, procedencia y evidencia.

#### Scenario: Alta válida de una IES verificada
- **WHEN** un superadministrador envía los datos obligatorios con evidencia de validación
- **THEN** el sistema crea la institución con procedencia manual verificada y permite consultar su detalle

#### Scenario: Alta con datos obligatorios incompletos
- **WHEN** un superadministrador omite datos obligatorios o evidencia de validación
- **THEN** el sistema no crea la institución y señala los campos que deben corregirse

#### Scenario: Alta de una sede vinculada
- **WHEN** un administrador crea una sede seccional y selecciona una IES padre válida
- **THEN** el sistema conserva la relación jerárquica y la muestra en ambos perfiles institucionales

### Requirement: Unicidad de identificadores institucionales
El sistema MUST tratar el código SNIES como identificador único de cada sede institucional. El NIT normalizado puede repetirse entre sedes de una misma persona jurídica y MUST indexarse para búsqueda sin exigir unicidad global.

#### Scenario: Código SNIES duplicado
- **WHEN** un administrador intenta crear o editar una IES con un código SNIES ya registrado
- **THEN** el sistema rechaza la operación e identifica el conflicto sin alterar los registros existentes

#### Scenario: NIT repetido entre sede principal y seccional
- **WHEN** la fuente o un administrador registra una sede seccional cuyo NIT normalizado coincide con el de su IES principal
- **THEN** el sistema permite el registro y conserva los códigos SNIES distintos de cada sede

#### Scenario: NIT equivalente en instituciones principales no relacionadas
- **WHEN** un administrador intenta crear una institución principal con un NIT normalizado que ya pertenece a otra institución principal
- **THEN** el sistema rechaza el conflicto sin impedir sedes relacionadas que comparten la persona jurídica

#### Scenario: NIT equivalente con formato diferente
- **WHEN** un administrador consulta un NIT que coincide después de quitar separadores y normalizar su dígito de verificación
- **THEN** el sistema encuentra todas las sedes relacionadas sin tratar el NIT como identificador único

### Requirement: Unicidad e identidad de programas
El sistema MUST identificar cada programa con las claves oficiales publicadas y MUST evitar duplicados entre sincronizaciones o excepciones manuales verificadas.

#### Scenario: Programa repetido en una nueva sincronización
- **WHEN** una ejecución recibe nuevamente un programa con la misma identidad oficial
- **THEN** el sistema actualiza el registro existente en lugar de crear otro

#### Scenario: Excepción manual encuentra coincidencia oficial
- **WHEN** una sincronización encuentra un programa oficial que corresponde a una excepción manual verificada
- **THEN** el sistema propone o ejecuta una conciliación segura que conserva sus vínculos docentes y trazabilidad

### Requirement: Catálogos y relaciones institucionales válidos
El sistema MUST aceptar únicamente valores definidos para tipo de sede, sector, carácter académico, naturaleza jurídica y estado oficial, y MUST impedir relaciones inválidas entre una IES y su institución padre.

#### Scenario: Valor de catálogo no permitido
- **WHEN** una solicitud incluye un valor no reconocido en un campo controlado
- **THEN** el sistema rechaza la solicitud e informa el campo inválido

#### Scenario: Relación circular entre instituciones
- **WHEN** un administrador intenta asignar una IES como su propia padre o crear un ciclo de parentesco
- **THEN** el sistema rechaza el cambio y conserva la jerarquía anterior

#### Scenario: Sede principal sin IES padre
- **WHEN** un administrador registra una institución con tipo de sede principal
- **THEN** el sistema permite guardar el registro sin IES padre

### Requirement: Edición de datos institucionales
El sistema MUST permitir a un administrador autorizado actualizar los datos de una IES y MUST aplicar las mismas validaciones exigidas durante su creación.

#### Scenario: Edición válida
- **WHEN** un administrador autorizado modifica datos permitidos con valores válidos
- **THEN** el sistema guarda los cambios y muestra la información actualizada

#### Scenario: Edición concurrente obsoleta
- **WHEN** un administrador intenta guardar una versión que cambió desde que abrió el formulario
- **THEN** el sistema rechaza la sobrescritura, informa el conflicto y permite recargar los datos recientes

### Requirement: Gestión del historial de acreditación institucional
El sistema MUST permitir registrar, consultar y corregir acreditaciones institucionales con tipo, estado, lugares cubiertos, resolución MEN, fecha de expedición, fecha de inicio, fecha de vencimiento, años de vigencia y observaciones.

#### Scenario: Registro de acreditación vigente
- **WHEN** un administrador registra una acreditación con resolución única, fechas coherentes y vigencia permitida
- **THEN** el sistema agrega el registro al historial y refleja que la IES tiene acreditación institucional vigente

#### Scenario: Fechas de acreditación incoherentes
- **WHEN** la fecha de vencimiento no es posterior a la fecha de inicio o contradice los años de vigencia informados
- **THEN** el sistema rechaza la acreditación e indica la inconsistencia

#### Scenario: Resolución duplicada para la misma IES
- **WHEN** un administrador intenta registrar dos veces la misma resolución ministerial en una institución
- **THEN** el sistema rechaza el duplicado y conserva el historial existente

#### Scenario: Vencimiento de la acreditación
- **WHEN** la fecha actual supera la fecha de vencimiento de la acreditación institucional más reciente
- **THEN** el sistema la presenta como vencida sin eliminar el registro histórico

### Requirement: Desactivación y reactivación de instituciones
El sistema MUST implementar la eliminación funcional mediante desactivación, conservar todos los datos relacionados y permitir la reactivación por un administrador autorizado.

#### Scenario: Desactivación confirmada
- **WHEN** un administrador autorizado confirma la desactivación de una IES activa
- **THEN** el sistema la marca como inactiva, conserva sus relaciones e historial y la excluye de selecciones operativas de instituciones activas

#### Scenario: Desactivación cancelada
- **WHEN** un administrador cancela la confirmación de desactivación
- **THEN** el sistema no modifica el estado de la institución

#### Scenario: Reactivación de una IES
- **WHEN** un administrador autorizado reactiva una institución inactiva
- **THEN** el sistema la devuelve al estado activo sin crear un registro duplicado

### Requirement: Auditoría de operaciones sobre IES
El sistema MUST registrar los accesos de detalle y todas las creaciones, ediciones, desactivaciones, reactivaciones y cambios de acreditación con actor, fecha, acción, resultado e identificadores afectados.

#### Scenario: Mutación exitosa auditada
- **WHEN** un administrador completa una operación que modifica una IES o su acreditación
- **THEN** el sistema registra el evento exitoso con los valores relevantes anteriores y posteriores

#### Scenario: Intento no autorizado auditado
- **WHEN** un usuario intenta ejecutar una operación administrativa sin permiso
- **THEN** el sistema rechaza la operación y registra el intento fallido sin almacenar secretos ni datos sensibles innecesarios

### Requirement: Manejo seguro de errores
El sistema MUST responder a errores de validación, autorización o persistencia con mensajes en español que orienten al usuario sin exponer detalles internos, credenciales ni información de otras instituciones.

#### Scenario: Error de persistencia
- **WHEN** la base de datos no puede completar una operación administrativa
- **THEN** el sistema conserva la consistencia de los datos, muestra un mensaje seguro y registra información técnica para diagnóstico

### Requirement: Sincronización semestral y manual
El sistema MUST sincronizar instituciones y programas automáticamente cada seis meses en fechas configurables de enero y julio, y MUST permitir que un superadministrador o desarrollador autorizado inicie la misma operación manualmente.

#### Scenario: Llega una fecha semestral configurada
- **WHEN** el calendario alcanza la fecha activa de enero o julio
- **THEN** el sistema inicia una única ejecución automática para ese periodo

#### Scenario: Ejecución manual autorizada
- **WHEN** un usuario autorizado solicita una sincronización fuera del calendario
- **THEN** el sistema inicia el mismo proceso y registra quién lo solicitó

#### Scenario: Ejecución manual no autorizada
- **WHEN** un usuario sin permiso intenta iniciar una sincronización
- **THEN** el sistema rechaza y audita el intento

### Requirement: Sincronización idempotente y recuperable
El sistema MUST normalizar y comparar la fuente antes de aplicar cambios, evitar duplicados, conservar registros históricos y mantener la última copia válida si la descarga o validación falla.

#### Scenario: Repetición del mismo conjunto de datos
- **WHEN** dos ejecuciones procesan el mismo contenido oficial
- **THEN** la segunda ejecución no crea duplicados ni cambios artificiales

#### Scenario: Fuente oficial no disponible
- **WHEN** una ejecución no puede descargar o validar la fuente
- **THEN** el sistema marca la corrida como fallida, conserva el catálogo vigente y notifica al responsable

#### Scenario: Registro ausente en una fuente válida
- **WHEN** una IES o programa previamente sincronizado ya no aparece en un conjunto oficial completo y válido
- **THEN** el sistema lo marca para revisión o inactivación sin borrarlo ni romper sus relaciones

### Requirement: Informe y trazabilidad de sincronización
El sistema MUST registrar cada corrida con origen, fechas, versión o huella de la fuente, solicitante, resultado y conteos de registros creados, actualizados, inactivados, sin cambios, inconsistentes y fallidos.

#### Scenario: Sincronización finalizada
- **WHEN** una ejecución termina con éxito total o parcial
- **THEN** el superadministrador puede consultar su resumen y los detalles que requieren revisión

#### Scenario: Fuente potencialmente desactualizada
- **WHEN** la fecha o versión publicada por la fuente supera el umbral operativo configurado
- **THEN** el sistema advierte la antigüedad sin reemplazar datos con una fuente no validada

### Requirement: Vinculación autodeclarada del docente
El sistema MUST permitir seleccionar IES y programas como vínculos personales o de membresía, pero MUST NOT convertir esa selección en autorización automática para consultar, editar o aprobar información privada.

#### Scenario: Selección válida de IES y programas
- **WHEN** un docente selecciona una IES activa y uno de sus programas activos
- **THEN** el sistema conserva el vínculo personal con origen autodeclarado, sin crear una responsabilidad curricular distinta de la asignación inicial definida por política

#### Scenario: Docente trabaja en varias instituciones
- **WHEN** un docente selecciona programas de más de una IES
- **THEN** el sistema conserva las vinculaciones separadas y exige responsabilidades o asignaciones independientes por institución para acceder a recursos privados

#### Scenario: Docente multi-IES con perfil contextual
- **WHEN** una misma persona tiene membresía y perfil DOCENTE vigente en varias IES
- **THEN** puede seleccionar cualquiera de sus IES activas y consultar CurricIA en modo lectura dentro del contexto seleccionado, sin mezclar facultades, programas o permisos de otra IES

#### Scenario: Perfil administrativo en una IES y DOCENTE en otra
- **WHEN** una persona tiene un cargo administrativo en una IES y DOCENTE en otra
- **THEN** la selección de contexto activa el conjunto de permisos correspondiente a esa IES: edición administrativa donde corresponda y solo lectura docente en la otra

#### Scenario: Asociar una nueva IES como docente
- **WHEN** una persona selecciona una IES nueva desde su perfil institucional con membresía DOCENTE
- **THEN** la plataforma activa DOCENTE para esa IES, registra el contexto y muestra CurricIA en consulta sin habilitar edición

#### Scenario: Selección incompatible
- **WHEN** un docente intenta vincular a una IES un programa que pertenece a otra
- **THEN** el sistema rechaza la relación y conserva las selecciones válidas

### Requirement: Desactivación recuperable de vínculos personales
El sistema MUST permitir desactivar asociaciones personales a IES y programas sin modificar sus registros del catálogo maestro. Los vínculos desactivados quedarán fuera de las listas activas, en una lista colapsable, y podrán reactivarse.

#### Scenario: Desactivar una IES
- **WHEN** un docente confirma la desactivación de una IES
- **THEN** el sistema la retira de sus IES activas, desactiva en cascada los vínculos activos a sus programas, conserva esos vínculos bajo la misma IES, no reasigna programas y registra la operación en auditoría

#### Scenario: Desactivar IES en bloque
- **WHEN** un docente selecciona varias IES activas y confirma su desactivación
- **THEN** el sistema desactiva en una sola operación las IES y sus programas asociados, no los reasigna y actualiza el contexto activo si estaba entre las seleccionadas

#### Scenario: Reactivar una IES con programas desactivados en cascada
- **WHEN** un docente reactiva una IES desactivada
- **THEN** el sistema restaura la IES y todos los programas que conservaban vínculo con ella al desactivarla, incluidos los que ya estaban inactivos, sin cambiar sus IES de origen

#### Scenario: Desactivar programas individualmente o en bloque
- **WHEN** un docente desactiva uno o varios programas vinculados a una IES activa
- **THEN** el sistema desactiva únicamente esas asociaciones personales, conserva su vínculo con la IES, no los reasigna y permite reactivarlos desde la lista colapsable

#### Scenario: Reactivar IES o programas en bloque
- **WHEN** un docente selecciona varios vínculos desactivados y confirma la reactivación
- **THEN** el sistema reactiva en una sola operación las IES y los programas elegibles, restaurando bajo cada IES solo los programas que seguían vinculados a ella

### Requirement: Eliminación permanente de asociaciones y datos académicos propios
El sistema MUST permitir eliminar permanentemente una asociación personal desactivada de IES o programa y todos los registros académicos creados por ese docente dentro del alcance eliminado, incluidas las dependencias que registren los módulos actuales o futuros. La eliminación MUST conservar los registros oficiales de IES y programas del catálogo MEN/SNIES y MUST estar limitada al propietario y al ámbito institucional/programático seleccionado.

#### Scenario: Eliminar una o más IES de mi espacio
- **WHEN** el docente confirma la eliminación permanente de una o más IES
- **THEN** el sistema elimina sus asociaciones personales, vínculos a programas y todos los datos académicos propios de esas IES, conserva el catálogo maestro y registra auditoría

#### Scenario: Eliminar un programa de mi espacio
- **WHEN** el docente confirma la eliminación permanente de un programa desactivado en una IES activa
- **THEN** el sistema elimina su asociación personal y todos los datos académicos propios creados para ese programa, sin eliminar el programa del catálogo maestro

#### Scenario: Eliminar programas en bloque
- **WHEN** el docente selecciona varios programas desactivados de sus IES activas y confirma su eliminación permanente
- **THEN** el sistema elimina sus asociaciones y datos académicos propios en una sola operación, conservando el catálogo oficial

#### Scenario: Cancelar eliminación permanente
- **WHEN** el docente cancela la confirmación de eliminación
- **THEN** el sistema no elimina asociaciones, datos académicos ni registros del catálogo maestro

#### Scenario: Desactivar la IES que define el contexto activo
- **WHEN** un docente desactiva su IES activa y conserva otras IES asociadas con programas activos
- **THEN** el sistema solicita seleccionar una de las vinculaciones restantes como contexto activo antes de continuar

#### Scenario: No quedan IES activas
- **WHEN** un docente desactiva su última IES activa
- **THEN** el sistema limpia el contexto activo y dirige al docente al flujo para agregar una IES y sus programas

### Requirement: Confirmaciones de cambios en vínculos docentes
El sistema MUST usar SweetAlert2 para solicitar confirmación antes de desactivar, reactivar o eliminar permanentemente una IES o un programa, y para informar el resultado de la operación en español.

#### Scenario: Confirmar una acción de vínculo
- **WHEN** un docente inicia una desactivación, reactivación o eliminación permanente
- **THEN** el sistema muestra un mensaje SweetAlert2 que identifica la IES o el programa y explica que desactivar no reasigna programas, mientras que eliminar borra los datos académicos propios y conserva el catálogo oficial

#### Scenario: Cancelar una acción de vínculo
- **WHEN** el docente cancela el mensaje de confirmación
- **THEN** el sistema cierra el mensaje sin modificar vínculos, catálogo maestro ni datos académicos

#### Scenario: Acción de vínculo completada
- **WHEN** el servidor confirma una desactivación, reactivación o eliminación permanente
- **THEN** el sistema muestra un mensaje SweetAlert2 de resultado y actualiza las listas correspondientes

### Requirement: Onboarding académico obligatorio
El sistema MUST exigir al menos una IES y un programa asociado antes de permitir el acceso a los módulos que crean o gestionan información académica.

#### Scenario: Perfil académico incompleto
- **WHEN** un usuario autenticado sin IES o programa intenta abrir un módulo académico
- **THEN** el sistema lo dirige al paso de selección y no crea información sin contexto

#### Scenario: Perfil académico completo
- **WHEN** el docente conserva al menos una IES y un programa válidos
- **THEN** el sistema permite continuar al contexto institucional activo

### Requirement: Acceso desde el menú lateral
El sistema MUST mostrar a todo docente autenticado un enlace `Instituciones` en el menú lateral, o en su equivalente responsive, que dirija a la gestión de sus IES y programas.

#### Scenario: Docente abre Instituciones desde el menú
- **WHEN** un docente selecciona `Instituciones` en la navegación lateral
- **THEN** el sistema abre `/configuracion/instituciones` y marca el enlace como activo dentro de esa sección

#### Scenario: Onboarding incompleto
- **WHEN** el docente aún no ha seleccionado al menos una IES y un programa
- **THEN** el enlace muestra un indicador de configuración pendiente y `/configuracion/instituciones` presenta el flujo para completarla

#### Scenario: Docente sin permisos administrativos
- **WHEN** un docente accede a `/configuracion/instituciones` sin permisos globales
- **THEN** el sistema muestra sus selecciones y el catálogo permitido sin controles de sincronización ni administración

#### Scenario: Superadministrador abre la sección
- **WHEN** un superadministrador accede a `/configuracion/instituciones`
- **THEN** el sistema muestra además un enlace protegido a las funciones administrativas autorizadas que abre `/configuracion/instituciones/catalogo`

### Requirement: Institución activa y aislamiento operativo
El sistema MUST mantener una institución activa perteneciente al usuario, pero MUST validar además responsabilidad, alcance, permiso y pertenencia del recurso en cada operación sensible.

#### Scenario: Cambiar institución activa
- **WHEN** el usuario cambia de IES activa
- **THEN** el sistema invalida permisos y recursos derivados de la IES anterior y resuelve las siguientes operaciones únicamente con el contexto nuevo

#### Scenario: Membresía sin permiso
- **WHEN** el usuario tiene la IES activa pero no una asignación vigente para el recurso solicitado
- **THEN** el sistema rechaza la operación sin revelar datos del recurso

#### Scenario: Selección de institución activa
- **WHEN** un docente con varias IES selecciona una de sus vinculaciones activas
- **THEN** el sistema cambia el contexto y muestra únicamente programas y operaciones de esa institución autorizadas por su alcance

#### Scenario: Contexto manipulado
- **WHEN** una solicitud intenta usar una institución que no pertenece al docente
- **THEN** el sistema rechaza la operación sin revelar datos de esa IES

#### Scenario: Vinculación activa eliminada por el docente
- **WHEN** el docente retira la IES que estaba activa y aún conserva otra vinculación
- **THEN** el sistema exige seleccionar un nuevo contexto antes de continuar

### Requirement: Privacidad entre docentes
El sistema MUST impedir que la selección de IES o programas conceda acceso al trabajo privado, responsabilidades, asignaciones o permisos de otros usuarios de la misma institución.

#### Scenario: Consultar trabajo privado de otro usuario
- **WHEN** un docente intenta abrir una malla, documento, prompt, asignación o configuración privada de otro usuario sin permiso y alcance compatibles
- **THEN** el sistema rechaza la consulta y registra el intento según la política de auditoría

#### Scenario: Administración multiinstitucional explícita
- **WHEN** un usuario requiere reportes agregados o gestión sobre varias IES
- **THEN** el sistema exige una capacidad multiinstitucional separada, explícita, limitada y auditable

#### Scenario: Docentes vinculados a la misma IES
- **WHEN** dos docentes autodeclaran la misma institución y programa
- **THEN** cada uno conserva acceso únicamente a sus recursos propios salvo una autorización compartida explícita futura

### Requirement: Reporte de programa faltante
El sistema MUST impedir la creación provisional por docentes y MUST ofrecer una solicitud interna con IES, nombre del programa, código SNIES opcional, sede o municipio y comentario.

#### Scenario: Docente reporta un programa ausente
- **WHEN** un docente no encuentra su programa y envía los datos mínimos
- **THEN** el sistema crea una solicitud `PENDIENTE`, la asocia al usuario y notifica por correo al superadministrador

#### Scenario: Falla el envío de correo
- **WHEN** la solicitud se guarda pero el transporte de correo falla
- **THEN** el sistema conserva la solicitud, registra el fallo y permite reintentar la notificación

#### Scenario: Docente consulta seguimiento
- **WHEN** el docente abre sus reportes
- **THEN** el sistema muestra el estado `PENDIENTE`, `EN_REVISION`, `RESUELTA` o `RECHAZADA` y la respuesta disponible

### Requirement: Resolución administrativa de faltantes
El sistema MUST permitir que un superadministrador resuelva una solicitud mediante sincronización, asociación a un programa existente o creación manual verificada con evidencia, sin perder la trazabilidad del reporte.

#### Scenario: Programa aparece después de sincronizar
- **WHEN** el superadministrador ejecuta la sincronización y encuentra el programa reportado
- **THEN** el sistema lo asocia a la solicitud, la marca resuelta y notifica al docente

#### Scenario: Creación manual validada
- **WHEN** el superadministrador confirma el programa en una fuente oficial pero la sincronización aún no lo contiene
- **THEN** el sistema crea una excepción manual verificada, registra evidencia y resuelve la solicitud

#### Scenario: Reporte rechazado
- **WHEN** la validación determina que el programa no existe o no pertenece a la IES indicada
- **THEN** el sistema registra el motivo, marca la solicitud rechazada y notifica al docente

### Requirement: Descubrimiento trazable de dominios institucionales
El sistema MUST extraer dominios candidatos desde sitios web, correos y otras fuentes oficiales vinculables a una IES, y MUST conservar fuente, fecha, valor original y resultado de normalización.

#### Scenario: Dominio obtenido del sitio oficial
- **WHEN** una sincronización recibe una URL institucional válida
- **THEN** el sistema extrae su dominio registrable como evidencia asociada a la IES sin activarlo por ese único hecho

#### Scenario: Dominio obtenido de un correo oficial
- **WHEN** una fuente complementaria del MEN contiene un correo que puede cruzarse de forma confiable con una IES
- **THEN** el sistema extrae el dominio, descarta la parte local y registra la procedencia sin almacenar el correo como credencial

#### Scenario: Fuente sin clave de conciliación
- **WHEN** un correo o dominio no puede relacionarse de forma inequívoca con un código institucional
- **THEN** el sistema lo omite de la activación automática y registra una incidencia revisable

### Requirement: Clasificación de confianza de dominios
El sistema MUST clasificar cada relación dominio-IES según la cantidad, independencia, consistencia y exclusividad de sus evidencias.

#### Scenario: Confianza alta y única
- **WHEN** fuentes oficiales concordantes relacionan un dominio no público con una sola IES activa
- **THEN** el sistema marca la relación como candidata de confianza alta para validación durante el primer inicio federado

#### Scenario: Dominio compartido o contradictorio
- **WHEN** el mismo dominio aparece en IES no relacionadas o las fuentes discrepan
- **THEN** el sistema marca la relación como ambigua y prohíbe su activación automática

#### Scenario: Dominio público o desechable
- **WHEN** una fuente contiene un dominio de correo público, temporal o excluido
- **THEN** el sistema conserva como máximo la incidencia y no lo propone como identidad institucional

### Requirement: Preservación de dominios validados
El sistema MUST conservar una relación dominio-IES ya validada cuando una sincronización posterior omita o cambie su evidencia, y MUST señalar la divergencia para revisión antes de revocarla.

#### Scenario: Evidencia desaparece de la fuente
- **WHEN** una sincronización válida deja de publicar un dominio previamente activado
- **THEN** el sistema conserva la relación activa, registra la ausencia y evita bloquear cuentas existentes automáticamente

#### Scenario: Nueva evidencia contradictoria
- **WHEN** una fuente posterior relaciona el dominio activo con otra IES
- **THEN** el sistema crea una incidencia de alta prioridad y suspende nuevas activaciones automáticas sin trasladar cuentas existentes

### Requirement: Progreso real de la sincronización manual
El sistema MUST mostrar al superadministrador que inicia una sincronización manual sus etapas reales, porcentaje, registros procesados, tiempo transcurrido y resultado, mediante un estado durable recuperable al recargar.

#### Scenario: Ejecución manual en curso
- **WHEN** el superadministrador inicia una sincronización desde la interfaz administrativa
- **THEN** el sistema muestra el avance de descarga, validación, dominios, comparación, aplicación y finalización con conteos verificables

#### Scenario: Recargar o cerrar la vista
- **WHEN** el superadministrador abandona y vuelve a la página durante una corrida manual
- **THEN** el sistema recupera la ejecución activa y continúa mostrando su última etapa confirmada sin iniciar otra corrida

#### Scenario: Sincronización manual fallida
- **WHEN** la ejecución falla en una etapa
- **THEN** el sistema identifica la etapa, muestra un mensaje seguro, conserva el último catálogo válido y permite consultar las incidencias

#### Scenario: Sincronización manual completada
- **WHEN** la ejecución termina
- **THEN** el sistema muestra altas, cambios, registros sin cambios, dominios candidatos, ambigüedades e incidencias y fija el progreso en finalizado

### Requirement: Visibilidad restringida del progreso manual
El sistema MUST restringir la vista de progreso detallado de una sincronización manual a superadministración y MUST impedir que docentes o usuarios anónimos consulten su estado interno.

#### Scenario: Docente solicita el progreso
- **WHEN** un usuario sin permiso administrativo consulta la ejecución o su detalle
- **THEN** el sistema rechaza la solicitud sin revelar fuentes, conteos, etapas ni errores

#### Scenario: Sincronización automática
- **WHEN** se ejecuta la sincronización programada de enero o julio
- **THEN** el sistema conserva su estado e informe operativo sin abrir ni publicar la experiencia de progreso manual

### Requirement: Exclusión mutua de sincronizaciones
El sistema MUST impedir una segunda sincronización mientras exista una ejecución vigente y MUST distinguir una corrida activa de otra abandonada mediante señales persistentes de actividad.

#### Scenario: Segundo inicio manual
- **WHEN** un superadministrador intenta iniciar otra sincronización mientras una corrida mantiene actividad válida
- **THEN** el sistema conserva la primera ejecución y dirige la interfaz hacia su estado actual

#### Scenario: Ejecución abandonada
- **WHEN** una corrida permanece sin actividad más allá del umbral operativo
- **THEN** el sistema la marca para recuperación o fallo controlado antes de permitir un reintento

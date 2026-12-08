# Vínculos docentes e institución activa

## Conceptos y permisos

- El **catálogo oficial** reúne las IES, sedes y programas publicados por MEN/SNIES. Sus identificadores, procedencia y huellas se conservan durante las sincronizaciones.
- El **catálogo personal** indica qué IES seleccionó el docente para su espacio de trabajo. Guardar esta selección no altera el catálogo maestro ni verifica una relación laboral.
- El **vínculo personal** relaciona al usuario con una IES y sus programas, con rol inicial `DOCENTE`. No concede acceso a recursos privados de otros docentes ni permisos de administración.
- La **institución activa** es el contexto de trabajo que el docente elige en la tabla `Mis instituciones asociadas`. El servidor comprueba el vínculo y que existan programas activos al procesar cada operación contextual.
- El **tenant operativo** representa una futura configuración académica compartida de la IES. No se crea ni se concede al marcar una institución en el perfil docente.

## Acceso y búsqueda de IES

La sección docente está en **Configuración → Instituciones**. El superadministrador también puede abrir la gestión del catálogo MEN/CNA, que conserva permisos administrativos independientes.

La búsqueda por autocompletado usa el nombre oficial o corto de la institución. El grid de sedes aparece al escribir y se oculta cuando el campo queda completamente vacío. Cada resultado muestra la IES, ciudad y departamento, tipo de sede y código SNIES; la columna de programas no se presenta en esta búsqueda. Las sedes de una misma IES aparecen en el resultado filtrado y el autocompletado mantiene el nombre de la IES como texto visible.

La tabla de resultados empieza mostrando 10 filas y permite elegir 25, 50 o 100. El docente marca las instituciones que quiere agregar y el botón **Guardar mi catálogo** aparece cuando hay una selección o cambios pendientes. Después de guardar, la búsqueda y sus sugerencias se limpian. La operación conserva el catálogo maestro.

## Contexto y programas

Las IES asociadas se muestran en una tabla separada, encima de la búsqueda del catálogo. El radio botón de la fila establece la institución activa. La tabla identifica la ciudad, sede y SNIES antes del menú **Acciones**; los programas se consultan o administran desde ese menú, no en una columna de la búsqueda nacional.

- **Ver programas** abre una ventana modal con la tabla y su paginador.
- **Seleccionar programas** abre la misma tabla con búsqueda por nombre y filtro por ciudad. Los cambios se guardan explícitamente desde la modal.
- **No encuentras tu programa** abre el formulario de reporte en una modal. El docente no crea programas provisionales; se envía una solicitud al equipo administrador.

El paginador de programas comienza en 10 filas y permite cambiar la cantidad. La modal de solo lectura conserva la tabla y el paginador sin controles de filtro.

## Desactivar, reactivar y eliminar

El menú de fila ofrece **Ver programas**, **Seleccionar programas**, **Desactivar** y **Eliminar**. Las acciones destructivas o reversibles muestran una confirmación SweetAlert2 que explica su alcance. Cancelar cierra el diálogo sin enviar una mutación.

Desactivar una IES la retira de la lista activa y desactiva en cascada sus programas personales. Los programas permanecen vinculados a su IES original; no se reasignan y el catálogo MEN/SNIES no cambia. Si era el contexto activo, el docente selecciona otro contexto válido cuando existe. Una IES reactivada recupera los programas que tenía vinculados al desactivarse, respetando su relación original.

Las IES y programas desactivados se muestran en una sección colapsable. Desde allí se pueden reactivar o eliminar, individualmente o en bloque cuando haya elementos seleccionados. Eliminar permanentemente requiere confirmar que también se borrarán los datos académicos propios del docente en el ámbito correspondiente. Esta eliminación no modifica las entradas oficiales del catálogo maestro.

## Módulos académicos

Cuando el docente tiene una configuración válida de IES y programas, el dashboard presenta el catálogo de submódulos disponibles, como CurricLI, SylabIA y PlaneIA. Cada operación académica futura debe validar en servidor la institución activa, el programa y la propiedad de los datos; la selección de IES no comparte automáticamente el trabajo con otros docentes.

## Confirmaciones, errores y auditoría

SweetAlert2 comunica confirmaciones y resultados en español. El mensaje de éxito aparece solo después de la respuesta exitosa del servidor. Los errores visibles no exponen información técnica ni datos de otras instituciones. La autorización, propiedad y cascada se aplican en servidor; la interfaz solo guía la interacción.
# Responsabilidades y asignaciones docentes

La vinculación a una IES o programa identifica una relación personal; no concede por sí sola acceso privado ni gobierno curricular.

## Flujo operativo

1. Configuración mantiene la membresía y la institución activa.
2. Una persona con permiso de delegación crea una responsabilidad con IES, alcance y vigencia.
3. Un responsable con alcance sobre el programa crea una asignación docente para curso, grupo y período.
4. PlaneaIA y los módulos docentes consultan únicamente asignaciones vigentes.
5. CurricIA usa responsabilidades separadas para editar, revisar, aprobar y publicar.
6. Al cerrar o revocar una asignación, las consultas nuevas se rechazan; el historial queda disponible solo para usuarios autorizados.

El cambio de institución activa invalida el contexto derivado anterior. Las rutas, Server Actions, APIs, archivos y servicios de IA vuelven a resolver la autorización en servidor.

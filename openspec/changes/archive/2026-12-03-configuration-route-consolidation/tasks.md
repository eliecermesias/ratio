# Tasks

## 1. Rutas dedicadas para Configuración

- [x] 1.1 Crear una ruta dedicada para cada opción del menú (`perfil`, `preferencias`, `instituciones`, `notificaciones`, `accesibilidad`, `cuenta-seguridad`, `servicios-ia` y `moodle-integraciones`) y retirar el despacho por `[section]`; verificar que cada slug tenga su propio directorio de ruta.
- [x] 1.2 Reutilizar las páginas y componentes existentes en las rutas dedicadas, conservando traducciones, controles de acceso y estado activo; verificar cada destino con el catálogo de navegación.

## 2. Configuración personal de instituciones

- [x] 2.1 Ubicar la vista y acciones de asociaciones personales en `/configuracion/instituciones` sin duplicar la gestión de catálogo; verificar la separación de responsabilidades y permisos en las rutas.
- [x] 2.2 Mantener `/configuracion/instituciones` como la página canónica de selección y vinculación personal, y conservar `/instituciones` y `/gestion-ies` como redirecciones compatibles.

## 3. Administración del catálogo institucional

- [x] 3.1 Reubicar catálogo MEN/CNA y sus acciones en `/configuracion/instituciones/catalogo`, conservando las comprobaciones de superadministrador; verificar que la vista y acciones usan la ruta canónica.
- [x] 3.2 Reubicar los detalles institucionales bajo `/configuracion/instituciones/catalogo/[id]` y la revisión de dominios bajo `/configuracion/instituciones/dominios`; verificar que los enlaces internos apuntan a esos directorios.
- [x] 3.3 Convertir `/admin/instituciones` y su ruta de detalle en redirecciones compatibles, preservando el ID y los parámetros admitidos; verificar los destinos en las entradas de ruta antiguas.

## 4. Navegación y referencias de ruta

- [x] 4.1 Actualizar sidebar, menú móvil, breadcrumbs y enlaces administrativos a las rutas canónicas; verificar que cada opción visible del menú coincide con su directorio dedicado.
- [x] 4.2 Actualizar redirects de acciones, `revalidatePath`, formularios y documentación de operación que referencien las rutas antiguas; verificar que no queden destinos obsoletos salvo redirecciones compatibles.

## 5. Integración de especificaciones

- [x] 5.1 Actualizar los casos de navegación afectados y conservar los requisitos de autorización, selección personal y administración global; verificar que las rutas canónicas y las redirecciones coinciden con las deltas de especificación.

## 6. Consolidación final de Instituciones

- [x] 6.1 Crear una copia mínima de la página de Configuración que se reemplazará; verificar que el respaldo queda fuera del árbol App Router.
- [x] 6.2 Mover la aplicación completa de `/instituciones` —página, detalle, acciones y componentes— a `/configuracion/instituciones`; verificar que todos sus componentes se importan desde el nuevo directorio.
- [x] 6.3 Redirigir `/instituciones` y `/instituciones/[id]` a las rutas canónicas y actualizar enlaces, acciones, revalidación, documentación y referencias de navegación.
- [x] 6.4 Ocultar la revisión de dominios del sidebar y del catálogo sin eliminar la ruta protegida de superadministrador.
- [x] 6.5 Verificar las rutas resultantes y ejecutar `npm run build`; confirmar que se generan las rutas canónicas y las redirecciones compatibles. Las redirecciones HTTP y la validación OpenSpec se verificaron; queda ejecutar el build cuando no haya un `npm run dev` activo para evitar interferencias en `.next`.

## Workflow follow-up

- Revisar y verificar el cambio antes de archivarlo.
- Archivar el cambio una vez aprobado.

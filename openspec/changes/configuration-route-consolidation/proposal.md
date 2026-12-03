# Proposal: configuration-route-consolidation

## Why

Las opciones de Configuración están concentradas en una ruta dinámica y la gestión institucional está repartida entre `configuracion/instituciones`, `gestion-ies` y `admin/instituciones`. La separación actual dificulta encontrar cada responsabilidad, mantener sus enlaces y entender cuál es la ruta administrativa vigente.

## What Changes

- Crear un directorio App Router por opción del menú de Configuración.
- Reubicar el flujo completo de `/instituciones` —selección, asociaciones personales, programas, solicitudes y detalles— en `configuracion/instituciones`, reemplazando allí la vista resumida de configuración.
- Usar `/configuracion/instituciones/catalogo` y `/configuracion/instituciones/catalogo/[id]` para administración y detalle del catálogo.
- Redirigir `/instituciones` y `/instituciones/[id]` al flujo canónico en Configuración; redirigir `/gestion-ies` a `/configuracion/instituciones`.
- Mantener `/admin/instituciones` como redirección al catálogo administrativo.
- Ocultar temporalmente la revisión de dominios de los menús y del catálogo.
- Guardar una copia mínima de la página de Configuración que se reemplazará antes de mover el flujo completo.
- Actualizar enlaces del menú, breadcrumbs, acciones, rutas de revalidación y pruebas para usar las rutas canónicas.

## Capabilities

### New Capabilities

- `configuration-navigation`: Rutas dedicadas para las opciones del menú de configuración y compatibilidad de las rutas anteriores.

### Modified Capabilities

- `institution-management`: Cambiar la entrada de gestión personal a `/configuracion/instituciones` y conservar `/instituciones` como ruta compatible de redirección.

## Impact

- Afecta rutas App Router, páginas, Server Actions, enlaces del sidebar, breadcrumbs, redirecciones y pruebas de interfaz/integración relacionadas con instituciones.
- No cambia el modelo de datos, permisos, reglas de vinculación ni comportamiento del catálogo MEN/CNA. No elimina la funcionalidad de revisión de dominios; solo la oculta temporalmente.

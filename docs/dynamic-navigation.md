# Operación de navegación dinámica

RATIO almacena la navegación global y modular en `navigation_menus` y `navigation_items`. `global-sidebar` es el único sidebar compartido; cada módulo usa una clave `module-topbar:<slug>` independiente.

## Inicialización

1. Aplicar migraciones con `npx prisma migrate deploy`.
2. Ejecutar `npx prisma db seed`.
3. Repetir el seed es seguro: concilia por `key` y no duplica registros. El campo `enabled` no se sobrescribe durante una actualización.

## Resolución

El servidor carga el menú, valida rutas internas, ordena por `sortOrder` y `key`, filtra `requiredPermission`, elimina agrupadores vacíos y calcula el elemento activo. El cliente recibe únicamente el árbol autorizado. Las rutas y acciones mantienen sus propias guardas; ocultar un enlace no concede ni revoca permisos.

La caché dura 30 segundos por clave. Toda futura mutación debe llamar `invalidateNavigationCache()` después de confirmar la transacción. Si PostgreSQL no responde, el sidebar se reduce a Inicio y Cuenta y seguridad; un topbar ausente muestra un estado indisponible y nunca toma herramientas de otro módulo.

## Cambios operativos

Esta entrega no incluye editor administrativo. Los cambios controlados se incorporan en `prisma/seed.ts`, se revisan y se despliegan como configuración versionada. No se deben editar claves estables ni mover un hijo a un menú diferente sin validar ciclos, rutas y permisos.

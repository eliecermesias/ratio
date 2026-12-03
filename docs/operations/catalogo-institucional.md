# Operación del catálogo institucional

## Fuente y mapeos

El adaptador `SocrataCatalogSource` consume los conjuntos públicos de Datos Abiertos identificados por `n5yy-8nav` (IES) y `upr9-nkiz` (programas). El conjunto de IES publica además la acreditación institucional, resolución, fecha y vigencia; la sincronización conserva ese acto como acreditación institucional de origen oficial y marca como no vigente la acreditación oficial previa cuando la fuente informa que la IES ya no está acreditada. Usa metadatos de los conjuntos como versión, consulta por páginas ordenadas, limita tamaño y duración y reintenta fallos transitorios. La respuesta se convierte a `CatalogSourceSnapshot`; `validateCatalogSnapshot` normaliza espacios, NIT y códigos, traduce sector/carácter/tipo de sede/estado y rechaza duplicados, jerarquías cíclicas, campos incompletos y programas huérfanos.

El SNIES de IES identifica cada sede. El NIT normalizado conserva el dígito de verificación y puede repetirse entre sedes de una misma persona jurídica. Un programa se identifica por institución SNIES y programa SNIES cuando el proveedor lo informa; si falta el código pero hay datos académicos, se usa una clave interna determinística y se señala que el SNIES no está informado. Las filas de relleno sin datos de programa se omiten. Los lugares del programa se guardan aparte.

## Ejecución manual

En `/configuracion/instituciones/catalogo`, una persona con `catalog.sync` puede iniciar una corrida manual. También puede invocarse el mismo servicio desde tareas operativas. Las credenciales se asignan mediante `INITIAL_SUPERADMIN_EMAIL` y `npm run db:seed`; no se publica un endpoint anónimo.

## Programación

El invocador de la plataforma debe enviar `POST /api/internal/catalog-sync` con `Authorization: Bearer $CATALOG_SYNC_TOKEN`. La ruta usa `America/Bogota`, lee `CatalogSyncSchedule` y ejecuta una corrida automática desde la fecha configurada en enero y julio. Debe programarse diariamente durante las ventanas de sincronización; la clave única por fuente y periodo evita repetir una corrida exitosa. Para reintentar correos pendientes todo el año, programar también `POST /api/internal/outbox` diariamente con el mismo token; ambos endpoints procesan hasta 20 notificaciones. La aplicación intenta enviar cada notificación inmediatamente después de guardar la solicitud o su resolución.

## Revisión y recuperación

Una corrida conserva origen, versión, huella, conteos, estado, errores y auditoría. Los registros oficiales ausentes generan incidencias para revisión; no se borran ni inactivan masivamente. Una fuente incompleta o un descenso superior al 20% respecto al último catálogo válido falla antes de aplicar cambios. Revisar `SOURCE_RECORD_ABSENT` y `SYNC_FAILED` en la bandeja de administración. Corregir la disponibilidad después de validar la fuente y evidencia. Las solicitudes docentes permanecen en la bandeja hasta asociar un programa, sincronizar o rechazar con respuesta.

Si el proveedor no responde, el run queda `FAILED`; volver a ejecutar manualmente después de verificar conectividad. Una sincronización repetida con los mismos datos no cambia los registros porque compara la huella de cada recurso. Los errores de correo quedan en `OutboxEvent` con reintento exponencial; revisar `lastError`, configurar `MAIL_TRANSPORT=smtp`, `MAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` y credenciales SMTP, y reintentar en la siguiente invocación protegida. `MAIL_TRANSPORT=log` se reserva para desarrollo.

## Prueba reproducible

Ejecutar `npm run test:unit`, `npm run test:integration`, `npm run test:interface`, `npx prisma validate` y `npx prisma migrate status`. La fixture versionada `tests/fixtures/catalog/v1/snapshot.json` sirve para probar normalización; nunca se debe usar para reemplazar la carga oficial de producción.

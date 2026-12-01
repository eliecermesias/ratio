# Tareas

## 1. Persistencia, permisos y soporte de pruebas

- [x] 1.1 Configurar scripts y entorno de pruebas unitarias, integración e interfaz para TypeScript/Next.js, y verificar que una prueba mínima de cada nivel se ejecuta con los comandos documentados.
- [x] 1.2 Ampliar Prisma con IES, jerarquía de sedes, programas, lugares de oferta, acreditaciones y metadatos de procedencia, y verificar el esquema con generación de cliente y `prisma validate`.
- [x] 1.3 Añadir modelos de corridas e incidencias de sincronización, vínculos usuario-IES-programa, contexto activo, solicitudes de faltantes, outbox de correo, roles globales y auditoría, y verificar relaciones y restricciones mediante pruebas de esquema.
- [x] 1.4 Crear la migración PostgreSQL con claves únicas, foráneas, versiones e índices, y verificar que se aplica sobre una base vacía y sobre el esquema actual sin perder usuarios de Auth.js.
- [x] 1.5 Crear una semilla idempotente para permisos globales, rol de superadministración y fechas configurables de enero/julio, y verificar que dos ejecuciones no duplican datos.
- [x] 1.6 Documentar la asignación segura del primer superadministrador, configuración de correo y calendario semestral, y verificar los pasos en un entorno local sin publicar endpoints administrativos.

## 2. Fuente oficial y sincronización del catálogo

- [x] 2.1 Definir el contrato `CatalogSource`, modelos normalizados y fixtures versionados de IES y programas, y verificar con pruebas de contrato que otra fuente puede implementarse sin cambiar los casos de uso.
- [x] 2.2 Implementar el cliente de la fuente oficial estructurada con metadatos, límites, reintentos y timeouts, y verificar mediante respuestas simuladas éxito, paginación, indisponibilidad y contenido malformado.
- [x] 2.3 Implementar normalización y validación de SNIES, NIT, sedes, programas, CINE, ubicaciones y relaciones, y verificar con pruebas duplicados, valores inválidos, ciclos y programas huérfanos.
- [x] 2.4 Implementar comparación por huella, procedencia e identidad oficial, y verificar que reprocesar el mismo conjunto no genera duplicados ni actualizaciones artificiales.
- [x] 2.5 Implementar la aplicación transaccional de altas, cambios y ausencias revisables sin borrado físico, y verificar que una fuente incompleta o inválida conserva íntegro el último catálogo válido.
- [x] 2.6 Implementar corridas, incidencias, conteos, candado de exclusión y auditoría, y verificar ejecuciones exitosas, parciales, fallidas y simultáneas.
- [x] 2.7 Implementar el comando o endpoint interno protegido y la programación configurable de enero/julio, reutilizando el mismo servicio para ejecución manual, y verificar con reloj controlado una sola corrida por periodo y una corrida manual autorizada.
- [x] 2.8 Documentar fuente, mapeos, frecuencia, recuperación, revisión de incidencias y procedimiento de sincronización manual, y verificar el runbook con una carga de prueba reproducible.

## 3. Vinculación docente y contexto institucional

- [x] 3.1 Implementar autorización del catálogo y permisos `catalog.sync`, `institutions.manage`, `programs.manage` y `catalog.requests.manage`, y verificar usuarios anónimos, docentes y superadministradores.
- [x] 3.2 Implementar selección autodeclarada de múltiples IES y programas con rol `DOCENTE`, y verificar que solo admite programas activos pertenecientes a la IES seleccionada.
- [x] 3.3 Implementar edición y retiro de vínculos conservando trazabilidad, y verificar escenarios multi-IES, eliminación parcial y ausencia de duplicados.
- [x] 3.4 Implementar institución activa persistente y validación en servidor para cada operación, y verificar cambio de contexto, afiliación retirada y manipulación de identificadores.
- [x] 3.5 Implementar el guard que exige al menos una IES y un programa antes de módulos académicos, y verificar redirección de perfil incompleto y acceso de perfil completo.
- [x] 3.6 Probar el aislamiento entre dos docentes de la misma IES y programa, y verificar que la autodeclaración no concede lectura de recursos privados ni permisos administrativos.
- [x] 3.7 Documentar la diferencia entre catálogo oficial, vínculo personal, institución activa y futuro tenant operativo, y verificar que los ejemplos de autorización coinciden con las pruebas.
- [x] 3.8 Implementar la desactivación recuperable de vínculos personales sin modificar el catálogo maestro, conservar auditoría y contexto, y mantener datos académicos propios hasta que el docente elija su eliminación permanente.
- [x] 3.9 Implementar desactivación en cascada de todos los programas vinculados a una IES, restauración de los que seguían asociados al reactivarla y desactivación individual o en bloque sin reasignar programas.
- [x] 3.10 Implementar eliminación permanente y transaccional de la asociación personal de una IES o programa y de los datos académicos propios de su alcance, mediante handlers extensibles para módulos futuros y preservando el catálogo MEN/SNIES.

## 4. Solicitudes de programas faltantes y correo

- [x] 4.1 Implementar outbox y adaptador de correo configurable con reintentos, y verificar que un fallo de transporte no revierte la solicitud ni pierde la notificación pendiente.
- [x] 4.2 Implementar creación y consulta personal de solicitudes con estados `PENDIENTE`, `EN_REVISION`, `RESUELTA` y `RECHAZADA`, y verificar validación, propiedad y auditoría.
- [x] 4.3 Implementar la bandeja administrativa y resolución por asociación existente, sincronización o excepción manual verificada con evidencia, y verificar cada ruta y sus permisos.
- [x] 4.4 Implementar notificaciones al crear y resolver solicitudes, y verificar plantillas en español, destinatarios, contenido mínimo y ausencia de datos sensibles.
- [x] 4.5 Implementar conciliación de excepciones `MANUAL_VERIFIED` con programas oficiales posteriores, y verificar que conserva vínculos docentes, solicitudes, identificadores internos y auditoría.
- [x] 4.6 Documentar validación y resolución de faltantes, y verificar el procedimiento completo desde el reporte docente hasta la notificación final.

## 5. Catálogo, acreditaciones e interfaces

- [x] 5.1 Implementar consultas paginadas de IES y programas con búsqueda, filtros, orden estable, disponibilidad y procedencia, y verificar identificadores, filtros combinados, ubicaciones múltiples y estados vacíos.
- [x] 5.2 Crear el onboarding para seleccionar IES y programas, impedir programas provisionales y enlazar el reporte de faltantes, y verificar por interfaz selección única, múltiple, incompatible e incompleta.
- [x] 5.3 Crear el selector persistente de institución activa y filtrar los programas visibles, y verificar por interfaz el cambio entre IES y la recuperación segura de un contexto inválido.
- [x] 5.4 Crear `/admin/instituciones` y vistas de programas con estado de fuente, búsqueda, detalle, sincronización manual e informes de corrida, y verificar visibilidad y acciones según permisos.
- [x] 5.5 Implementar CRUD administrativo de excepciones verificadas, disponibilidad y correcciones controladas con concurrencia optimista, y verificar evidencia obligatoria, conflictos y preservación de valores oficiales.
- [x] 5.6 Implementar historial de acreditación institucional, lugares cubiertos y cálculo de vigencia, y verificar resoluciones duplicadas, fechas incoherentes, renovaciones y vencimiento con reloj controlado.
- [x] 5.7 Añadir desactivación/reactivación accesible sin borrado físico y mensajes seguros en español, y verificar cancelación, confirmación, teclado y exclusión de nuevas selecciones.
- [x] 5.8 Convertir el enlace provisional `Institución` del menú lateral en `Instituciones` con destino real `/instituciones`, estado activo para rutas hijas, equivalente responsive e indicador accesible de onboarding pendiente; verificar navegación docente, ausencia de controles administrativos, acceso secundario del superadministrador y protección de URLs directas.
- [x] 5.9 Añadir en `Mis instituciones` desactivación de IES/programas, panel de vínculos desactivados, reactivación y eliminación permanente con protección del catálogo maestro.
- [x] 5.10 Integrar SweetAlert2 para confirmar desactivación, reactivación y eliminación permanente, y mostrar resultado en español solo después de la respuesta del servidor; verificar cancelación sin mutaciones y tratamiento seguro de errores.
- [x] 5.11 Añadir el panel colapsable de IES/programas desactivados, acciones visibles `Desactivar`, reactivación y desactivación en bloque de programas filtrados.
- [x] 5.12 Añadir eliminación permanente de IES/programas desactivados con confirmación SweetAlert2 explícita sobre el borrado de datos académicos propios y preservación del catálogo maestro.
- [x] 5.13 Añadir selección múltiple y operaciones transaccionales para desactivar/eliminar IES y reactivar/eliminar IES o programas, con confirmaciones y cambio seguro del contexto activo.
- [x] 5.14 Extraer los controles accesibles de checkbox y radio y el menú de acciones de fila a componentes compartidos; conservar en Instituciones los textos, iconos y operaciones propias.

## 6. Verificación integrada

- [x] 6.1 Ejecutar suite completa, lint, generación de Prisma y build de producción, y corregir hasta que todos los comandos finalicen sin errores.
- [x] 6.2 Probar de extremo a extremo sincronización inicial, repetida, semestral y manual; onboarding multi-IES; cambio de contexto; reporte y resolución de faltante; acreditación y denegación de acceso, verificando auditoría y outbox.
- [x] 6.3 Simular indisponibilidad y fuente incompleta, y verificar que RATIO conserva el catálogo previo, informa el fallo y permite reintentar sin duplicar datos.
- [x] 6.4 Ejecutar `openspec validate gestion-ies --strict` y verificar que implementación y documentación satisfacen todos los escenarios de `institution-management` antes de solicitar archivo.
- [x] 6.5 Verificar desactivación de IES y programas con y sin datos académicos propios, reactivación con restauración selectiva, cambios del contexto activo, preservación del catálogo maestro y flujos SweetAlert2 de confirmar, cancelar y error.
- [x] 6.6 Verificar cascada y restauración de todos los programas que seguían vinculados, desactivación en bloque, eliminación acotada a los datos propios y preservación del catálogo oficial.
- [x] 6.7 Verificar selección múltiple, desactivación y eliminación de IES, y reactivación/eliminación en bloque de IES y programas con auditoría y contexto consistente.
- [x] 6.8 Verificar tipos TypeScript y lint después de extraer los componentes compartidos y actualizar los estilos del menú flotante.

## Seguimiento del flujo

- Archivar el cambio después de que la implementación sea revisada y verificada.

# Tasks

## 1. Inventario y contrato de autorización

- [x] 1.1 Inventariar páginas, Server Actions, APIs, consultas, descargas, exportaciones y servicios que usan `UserInstitution`, `UserProgram` o `activeInstitutionId` como autorización; verificar un mapa de superficies con ruta, recurso, institución, acción y permiso esperado.
- [x] 1.2 Definir el catálogo de recursos, acciones, responsabilidades, tipos de alcance y estados de asignación en español; verificar que cada requisito de las especificaciones tenga una política identificable.
- [x] 1.3 Implementar el resolvedor de contexto institucional y la política de denegación por defecto como una interfaz reutilizable por páginas, acciones, APIs y servicios; verificar casos permitidos, sin contexto, fuera de alcance y entre IES con pruebas unitarias.
- [x] 1.4 Documentar el contrato de autorización, sus errores seguros y el uso obligatorio desde Server Actions; verificar que la documentación identifique `institutionId` del cliente como dato no confiable.

## 2. Modelo de datos y responsabilidades

- [x] 2.1 Añadir modelos Prisma para catálogo/asignación de responsabilidades, alcances y estados con fechas, asignador y auditoría; verificar migración, índices y restricciones de unicidad mediante `prisma validate` y pruebas de esquema.
- [x] 2.2 Añadir validaciones de pertenencia para que responsabilidad, programa, curso, malla y documento compartan IES; verificar que una combinación cruzada sea rechazada dentro de transacción.
- [x] 2.3 Implementar creación, edición, delegación y revocación de asignaciones con permisos limitados por alcance; verificar vigencia, no elevación y auditoría mediante pruebas unitarias e integración.
- [x] 2.4 Sembrar el catálogo inicial de responsabilidades sin crear permisos globales implícitos; verificar que las responsabilidades estén disponibles en español y que sus capacidades sean descriptivas.
- [x] 2.5 Actualizar `docs/institutional-federated-identity.md` y la documentación de operación para distinguir membresía, responsabilidad, alcance y permiso; verificar que no describa la asociación personal como autorización.

## 3. Asignaciones docentes y contexto activo

- [x] 3.1 Añadir `TeachingAssignment` con IES, programa, curso, grupo, período, vigencia y estado; verificar claves foráneas, pertenencia institucional e historial con pruebas de integración.
- [x] 3.2 Implementar la resolución de consulta docente desde asignaciones vigentes, separada de la autorización de gobierno curricular; verificar que un docente vea su curso autorizado en lectura y no pueda editar/publicar por esa relación.
- [x] 3.3 Actualizar el cambio de institución activa para invalidar permisos, datos derivados y respuestas dependientes del contexto anterior; verificar el cambio A→B, expiración y revocación con pruebas de sesión y caché.
- [x] 3.4 Migrar los vínculos existentes conservando `UserInstitution`/`UserProgram` como membresía o selección personal y crear asignaciones iniciales solo cuando exista evidencia suficiente; verificar que relaciones ambiguas queden sin acceso privado.
- [x] 3.5 Documentar el flujo de asignación docente y su diferencia con CurricIA; verificar que el procedimiento incluya sustitución, cierre de período y consulta histórica autorizada.

## 4. CurricIA y documentos curriculares

- [x] 4.1 Proteger consultas y mutaciones de mallas con responsabilidad, alcance, permiso y pertenencia IES; verificar escenarios de director con dos programas, programa ajeno y docente en modo consulta.
- [x] 4.2 Separar permisos de edición, revisión, aprobación y publicación de mallas y documentos; verificar transiciones válidas, rechazo de docentes sin responsabilidad y conservación del historial.
- [x] 4.3 Validar que documentos, reemplazos y relaciones históricas permanezcan dentro del mismo programa/IES; verificar que una relación entre IES sea rechazada sin filtrar información.
- [x] 4.4 Añadir pruebas de integración de CurricIA para los escenarios de la filosofía y actualizar `docs/curricia.md` con el contrato de responsabilidades y asignaciones; verificar que la documentación coincida con las rutas reales.
- [x] 4.5 Permitir y documentar el perfil DOCENTE en múltiples IES, incluyendo la combinación de un perfil administrativo en una IES y DOCENTE en otra; verificar que la consulta de CurricIA sea de solo lectura y se resuelva únicamente con la IES activa.
- [x] 4.6 Activar automáticamente DOCENTE en alcance institucional al asociar o reactivar una IES para una membresía docente, sin duplicar perfiles administrativos y con auditoría de solo lectura.

## 5. APIs, archivos, IA y auditoría

- [x] 5.1 Aplicar la política común a APIs y búsquedas de contexto curricular, incluyendo respuestas de no autorización que no confirmen existencia de recursos ajenos; verificar bypass por URL y parámetros manipulados.
- [x] 5.2 Proteger resolución de archivos, descargas y exportaciones desde el recurso propietario y su IES, no desde la ruta física; verificar acceso permitido, acceso ajeno y auditoría del rechazo.
- [x] 5.3 Filtrar prompts, contexto y salidas de servicios de IA por IES, responsabilidad, alcance y asignación; verificar que no se mezclen documentos, cursos o historiales entre tenants.
- [x] 5.4 Extender eventos de auditoría para decisiones permitidas/rechazadas, asignaciones y cambios de contexto con actor, IES, responsabilidad, alcance, recurso, acción, resultado, fecha y motivo seguro; verificar ausencia de secretos.

## 6. Navegación contextual y accesibilidad

- [x] 6.1 Actualizar la navegación dinámica para derivar módulos y acciones de capacidades efectivas, mostrando estados comprensibles de solo lectura, pendiente o no disponible; verificar que la UI no habilite acciones rechazadas por servidor.
- [x] 6.2 Implementar estados de acceso con labels visibles o accesibles, foco visible, orden de teclado, mensajes de error cercanos y recuperación clara; verificar con la suite de accesibilidad de interfaz.
- [x] 6.3 Revisar responsive a 375 px, escritorio y orientación horizontal sin scroll horizontal, con targets táctiles adecuados, breadcrumbs en rutas profundas y foco en contenido tras cambios de ruta; verificar manualmente y con pruebas de interfaz.
- [x] 6.4 Añadir alternativa de teclado para cualquier arrastre de malla y respetar `prefers-reduced-motion`; verificar navegación sin puntero, lector de pantalla y movimiento reducido.

## 7. Migración, seguridad y verificación integrada

- [x] 7.1 Ejecutar migración de datos en entorno de prueba con respaldo y reporte de vínculos sin asignación; verificar que el catálogo oficial MEN/SNIES no se modifique ni duplique.
- [x] 7.2 Activar enforcement por fases con telemetría de decisiones rechazadas y procedimiento de rollback operativo sin restaurar autorización implícita; verificar consistencia después de reinicio y despliegue parcial.
- [x] 7.3 Ejecutar pruebas unitarias, integración, interfaz y seguridad para los escenarios A–F de la filosofía, incluyendo director en IES A/docente en IES B, usuario asociado sin responsabilidad, cambio de contexto y acceso directo a API/archivo; verificar que todas pasen.
- [x] 7.4 Ejecutar `openspec validate --change "ratio-platform-philosophy" --strict` y la suite de proyecto relevante; corregir cualquier requisito, escenario o tarea incompleta y conservar el reporte de verificación.

## Workflow follow-up

- Revisar la propuesta y el diseño con el equipo antes de iniciar la implementación.
- Aplicar el cambio mediante el flujo `openspec-apply-change` y completar las verificaciones de cada tarea.
- Archivar el cambio únicamente después de validar migración, aislamiento multi-IES, auditoría y evidencia UI/UX.

# Tasks

## 1. Modelo de seguridad y capacidades

- [x] 1.1 Normalizar la relación entre responsabilidades y permisos, agregar perfiles de plataforma/institucionales y asignaciones con IES, alcance, vigencia y estado; verificar `prisma validate`, migración reversible e índices de pertenencia.
- [x] 1.2 Migrar y sembrar responsabilidades, permisos y perfiles iniciales sin perder asignaciones existentes; verificar conteos, unicidad y que no se creen permisos globales implícitos.
- [x] 1.3 Implementar el resolvedor de capacidades efectivas `usuario -> perfil -> responsabilidad -> permiso` con separación de roles globales; verificar alcance, fechas, revocación, IES cruzada y no elevación mediante pruebas unitarias.
- [x] 1.4 Implementar Server Actions/servicios de usuarios, perfiles, responsabilidades, permisos y asignaciones con auditoría; verificar que toda mutación use autorización del servidor y rechace autoasignación o delegación superior.
- [x] 1.5 Documentar el contrato de Seguridad y actualizar las especificaciones operativas de autorización; verificar que la documentación distinga membresía, perfil, responsabilidad, permiso y alcance.

## 2. Módulo de Seguridad y navegación

- [x] 2.1 Crear rutas y layout del módulo Seguridad con `Mi acceso`, `Usuarios`, `Perfiles`, `Responsabilidades`, `Permisos`, `Asignaciones` y `Auditoría`; verificar navegación directa, breadcrumbs y protección por capacidad.
- [x] 2.2 Implementar el sidebar de Seguridad reutilizando el patrón de Configuración, con Heroicons de outline, estado activo, colapso, tooltips, foco visible y panel móvil; verificar teclado, viewport móvil y modo reducido.
- [x] 2.3 Implementar `Mi acceso` para todos los usuarios con resumen de IES, perfiles, responsabilidades, permisos efectivos, alcance y vigencia; verificar que no exponga datos de otras IES.
- [ ] 2.4 Implementar gestión de usuarios y perfiles con estados de solo consulta, pendiente y no disponible según permisos; verificar CRUD autorizado, validación de alcance y mensajes cercanos al control.
- [ ] 2.5 Implementar gestión de responsabilidades, permisos y asignaciones con filtros por IES, programa, estado y vigencia; verificar que las acciones no autorizadas estén deshabilitadas en UI y rechazadas por Server Action.
- [ ] 2.6 Implementar consulta de auditoría de Seguridad con filtros y paginación; verificar que muestre actor, IES, alcance, resultado y fecha sin secretos ni datos fuera del alcance.

## 3. Selección y cambio de contexto institucional

- [ ] 3.1 Implementar la resolución post-login que detecte IES única, múltiples IES, contexto inexistente, vencido o revocado; verificar redirecciones y estados mediante pruebas de integración.
- [x] 3.2 Crear la pantalla de selección de IES con tarjetas ordenadas alfabéticamente, búsqueda, teclado, estados de carga y transición accesible; verificar `aria-live`, prevención de doble envío y `prefers-reduced-motion`.
- [ ] 3.3 Implementar la acción segura para establecer `UserActiveContext`, auditar el cambio e invalidar cachés y datos derivados; verificar rechazo de IES manipulada y aislamiento A→B.
- [x] 3.4 Añadir el control global `Cambiar IES` al shell y actualizar header, breadcrumbs y navegación contextual; verificar que el cambio refresque módulos y resetee filtros dependientes.
- [ ] 3.5 Cargar preferencias, módulos y capacidades de la IES elegida con estados de progreso y recuperación ante error; verificar que una falla no deje un contexto parcialmente activo.

## 4. Integración con CurricIA

- [x] 4.1 Eliminar el selector institucional de CurricIA y resolver la IES únicamente desde `UserActiveContext`; verificar acceso directo con parámetros de otra IES y respuesta segura.
- [x] 4.2 Mantener únicamente el selector de programas asociados a la IES activa, ordenado alfabéticamente y filtrado por estado; verificar que programas de otra IES nunca aparezcan.
- [ ] 4.3 Actualizar malla, tabla de cursos, gráfico y modales al cambiar la IES o el programa; verificar revalidación, limpieza de estado local y ausencia de datos obsoletos.
- [x] 4.4 Actualizar pruebas y documentación de CurricIA para describir el contexto global y el filtro de programas; verificar que las rutas reales y mensajes de acceso coincidan.

## 5. Integración y verificación final

- [ ] 5.1 Ejecutar pruebas unitarias, integración, UI/accesibilidad y seguridad para usuarios comunes, administradores institucionales, superadministrador, desarrollador y escenarios multi-IES; verificar todos los escenarios de las especificaciones.
- [x] 5.2 Ejecutar `openspec validate --change "security-contextual-institution-selection" --strict`, `npx tsc --noEmit`, `npm run lint` y la suite relevante; corregir cualquier requisito, escenario o tarea incompleta.

## Workflow follow-up

- Revisar el cambio implementado y confirmar el comportamiento visual en 375 px, escritorio y orientación horizontal.
- Archivar el cambio cuando la revisión funcional y de seguridad esté aprobada.

# Tasks

## 1. Persistencia de identidad institucional

- [x] 1.1 Añadir modalidad de cuenta, vínculo corporativo, origen de pertenencia y restricciones de unicidad al esquema Prisma; verificar con migración, `prisma validate` y pruebas de restricciones.
- [x] 1.2 Modelar evidencias, candidatos y bindings de dominio con procedencia y estado de revisión; verificar que las pruebas de repositorio conserven historial y no sobrescriban bindings validados.
- [x] 1.3 Extender los trabajos de sincronización con etapa, progreso, heartbeat, lease y error seguro; verificar migración y pruebas de transición de estados.

## 2. Autenticación y alta federada

- [x] 2.1 Configurar Microsoft y Google como proveedores federados conservando credenciales y GitHub existentes; verificar inicio, cancelación y error con pruebas de callbacks.
- [x] 2.2 Implementar selección explícita de cuenta individual o corporativa en el primer ingreso; verificar que el onboarding no permita completar una cuenta corporativa sin IES resuelta.
- [x] 2.3 Implementar resolución transaccional de identidad, dominio y pertenencia corporativa; verificar activación única, reintentos idempotentes y rollback ante fallos.
- [x] 2.4 Impedir la fusión implícita de correos o proveedores distintos; verificar con pruebas que dos identidades externas separadas no comparten perfil, IES ni contexto.

## 3. Descubrimiento y validación de dominios

- [x] 3.1 Incorporar adaptadores de fuentes oficiales suplementarias para sitios y correos institucionales; verificar fixtures de MEN y trazabilidad por fuente, fecha y valor original.
- [x] 3.2 Implementar normalización de dominios y exclusión de proveedores públicos o genéricos; verificar casos de subdominios, mayúsculas, URLs, correos inválidos y dominios compartidos.
- [x] 3.3 Implementar clasificación determinista de confianza y detección de ambigüedad; verificar que solo una coincidencia única de alta confianza sea elegible para activación automática.
- [x] 3.4 Crear la bandeja de revisión del superadministrador para candidatos ambiguos o divergentes; verificar aprobar, rechazar y conservar bindings previamente validados con auditoría.

## 4. Aislamiento de cuenta corporativa

- [x] 4.1 Aplicar guardas de sesión y repositorio para limitar una cuenta corporativa a su única IES; verificar rechazo de rutas, acciones y consultas cruzadas.
- [x] 4.2 Mantener en cuentas individuales la vinculación de varias IES y la selección explícita de contexto; verificar que la modalidad individual no herede restricciones corporativas.
- [x] 4.3 Impedir que el primer usuario de un dominio reciba privilegios administrativos; verificar que la pertenencia inicial use el rol mínimo y que toda elevación sea explícita y auditable.
- [x] 4.4 Integrar Configuración > Instituciones con las reglas de modalidad; verificar acciones multi-IES para cuentas individuales y única IES de solo lectura para corporativas.

## 5. Sincronización manual con progreso real

- [x] 5.1 Separar la sincronización manual en trabajo persistente con lease, heartbeat y recuperación; verificar que una petición HTTP no sea dueña de la ejecución y que un trabajo huérfano sea recuperable.
- [x] 5.2 Implementar staging y aplicación atómica por etapas con progreso ponderado basado en unidades reales; verificar que el catálogo visible no quede parcialmente aplicado ante un fallo.
- [x] 5.3 Exponer progreso y resultado únicamente al superadministrador que consulta una ejecución manual; verificar autorización, actualización en vivo y ausencia de esta UI en ejecuciones automáticas.
- [x] 5.4 Bloquear ejecuciones concurrentes incompatibles y mostrar el trabajo vigente; verificar carrera entre dos solicitudes y reintento tras finalizar o expirar el lease.

## 6. Verificación integrada

- [x] 6.1 Ejecutar pruebas end-to-end de alta individual, alta corporativa, dominio ambiguo y separación entre identidades; verificar que todos los escenarios de las especificaciones pasen.
- [x] 6.2 Ejecutar revisión de seguridad sobre aislamiento multi-IES, secretos OAuth, callbacks y auditoría; verificar que no se registren tokens ni datos sensibles.
- [x] 6.3 Documentar fuentes, reglas de confianza, operación de revisión y recuperación de sincronizaciones; verificar que los procedimientos puedan ejecutarse en un entorno de prueba.

## Workflow follow-up

- Archivar el cambio después de implementar y aprobar la revisión del proyecto.
- Verificar las especificaciones sincronizadas tras el archivo.

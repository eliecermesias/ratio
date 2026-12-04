# Tasks

## 1. Modelo de integración Moodle

- [x] 1.1 Añadir instancias Moodle por IES, alcances académicos y metadatos de capacidad al esquema Prisma; verificar migración, unicidad por tenant y `prisma validate`.
- [x] 1.2 Añadir conexiones de usuario por instancia y referencias opacas a secretos; verificar que ninguna URL, respuesta o registro persista tokens en texto claro.
- [x] 1.3 Añadir espejo mínimo de cursos y vínculos con cursos/programas RATIO; verificar claves de idempotencia y aislamiento institucional con pruebas de repositorio.

## 2. Adaptadores y autorización externa

- [ ] 2.1 Definir el contrato de adaptador por capacidades para OAuth 2 y servicios web; verificar implementaciones con fixtures de descubrimiento, cursos, paginación y errores Moodle.
- [ ] 2.2 Implementar autorización y revocación por usuario e instancia mediante el almacén cifrado de secretos; verificar callback, expiración, renovación y revocación sin exponer credenciales.
- [x] 2.3 Detectar capacidades disponibles sin asumir configuración uniforme entre Moodle; verificar degradación segura cuando una instancia no soporte una operación.

## 3. Autorización RATIO y aislamiento

- [x] 3.1 Aplicar guardas de pertenencia y contexto activo a todas las operaciones Moodle; verificar que una cuenta corporativa solo acceda a su IES y una individual solo a sus IES vinculadas.
- [x] 3.2 Aplicar alcance de pregrado, posgrado, compartido u otro a instancias y cursos; verificar filtrado correcto cuando una plataforma sirve uno o varios niveles.
- [x] 3.3 Auditar conexión, revocación, sincronización y vinculación sin registrar secretos; verificar eventos exitosos y fallidos con lista permitida de metadatos.

## 4. Descubrimiento y vinculación de cursos

- [x] 4.1 Implementar sincronización controlada bajo demanda de los cursos visibles para el usuario; verificar idempotencia, límites, reintentos y marcas de última sincronización.
- [x] 4.2 Implementar búsqueda y comparación de cursos Moodle con cursos/programas RATIO; verificar coincidencias por código y vinculación manual ante ambigüedad.
- [x] 4.3 Restringir el MVP a lectura, descubrimiento y vinculación; verificar que no existan acciones para notas, contenidos, matrículas ni mutaciones Moodle.

## 5. Interfaces de administración y usuario

- [x] 5.1 Crear administración de instancias y alcances para responsables autorizados de la IES; verificar validaciones, permisos y presentación de capacidades detectadas.
- [x] 5.2 Integrar Configuración > Moodle e integraciones con conexión, estado, sincronización y revocación por usuario; verificar IES activa y estados vacío, conectado, expirado, sin capacidad y error recuperable.
- [x] 5.3 Crear interfaz de vinculación de cursos mostrando IES y nivel académico; verificar que no se mezclen cursos entre instituciones o niveles incompatibles.

## 6. Verificación integrada

- [x] 6.1 Ejecutar pruebas end-to-end con instancias separadas de pregrado y posgrado y una instancia compartida; verificar todos los escenarios de la especificación.
- [ ] 6.2 Ejecutar revisión de seguridad de SSRF, callbacks OAuth, cifrado, logs y aislamiento multi-IES; verificar rechazo de hosts o redirecciones no autorizados.
- [ ] 6.3 Documentar registro de instancias, capacidades requeridas, conexión de usuario y recuperación de errores; verificar el procedimiento en un Moodle de prueba.

## Workflow follow-up

- Archivar el cambio después de implementar y aprobar la revisión del proyecto.
- Verificar las especificaciones sincronizadas tras el archivo.

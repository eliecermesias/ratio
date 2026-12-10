# Tasks

## 1. Persistencia y límites de seguridad

- [x] 1.1 Añadir preferencias, catálogo de proveedores, conexiones personales y selecciones default/fallback al esquema Prisma; verificar migración, restricciones de propiedad y `prisma validate`.
- [x] 1.2 Implementar el límite `SecretStore` con cifrado versionado y rotación; verificar round-trip, llave incorrecta, rotación y ausencia de secretos en serialización.
- [x] 1.3 Implementar repositorios ligados a la identidad de sesión; verificar pruebas que rechacen lectura, mutación o uso de conexiones ajenas.

## 2. Configuración personal y acceso

- [x] 2.1 Implementar servicios y acciones para perfil, preferencias, notificaciones y accesibilidad; verificar validación, autorización y conservación del último estado ante error.
- [x] 2.2 Implementar las ocho rutas y el catálogo tipado de navegación; verificar orden, acceso directo protegido, estado activo, disponibilidad y funcionamiento en pantalla pequeña.
- [x] 2.3 Implementar la fachada Instituciones para cuentas individuales y corporativas; verificar multi-IES editable en la primera y única IES de solo lectura en la segunda.
- [x] 2.4 Implementar la fachada Moodle e integraciones delegando en `moodle-integration`; verificar filtrado por IES activa y estado explicativo cuando no esté disponible.

## 3. Cuenta, seguridad y privacidad

- [x] 3.1 Implementar consulta de métodos de acceso y cambio de contraseña local; verificar cuentas locales, federadas y mixtas sin exponer tokens.
- [x] 3.2 Implementar listado y revocación de sesiones, incluida la acción cerrar las demás; verificar invalidación efectiva, metadatos mínimos y auditoría segura.
- [x] 3.3 Implementar recuperación con respuesta uniforme, token de uso único y expiración; verificar cuenta existente/inexistente, reutilización y vencimiento.
- [x] 3.4 Implementar el límite extensible de MFA/passkeys y verificación reciente; verificar alta, desafío, recuperación y protección de operaciones sensibles según capacidad habilitada.
- [x] 3.5 Implementar exportación personal y desactivación lógica con política de retención; verificar paquete limitado y caduco, revocación de sesiones/conexiones y conservación justificada.

## 4. Español e inglés

- [x] 4.1 Instalar y configurar `next-intl` para App Router con `es-CO` predeterminado y `en`; verificar renderizado de servidor y cliente en ambos locales.
- [x] 4.2 Crear catálogos tipados para navegación, formularios, estados, errores y accesibilidad; verificar paridad de claves mediante prueba automatizada.
- [x] 4.3 Implementar selector y persistencia de idioma por usuario; verificar primer ingreso en español y restauración de inglés en una nueva sesión.
- [x] 4.4 Localizar fechas, horas, números y mensajes devueltos por acciones; verificar fixtures de ambos locales y ausencia de textos visibles sin catalogar.

## 5. Catálogo y conexiones de IA

- [x] 5.1 Crear catálogo administrable por superadministrador para Copilot, Gemini, OpenAI, Claude y DeepSeek; verificar permisos y que la administración global no acceda a secretos personales.
- [x] 5.2 Definir contrato de adaptadores por capacidades y métodos de autorización; verificar fixtures de conexión, prueba, renovación, revocación y capacidad no soportada.
- [x] 5.3 Implementar conexión personal por OAuth delegado o clave API según el adaptador; verificar estados conectado, expirado, revocado y error recuperable.
- [x] 5.4 Implementar interfaces para conectar, probar, consultar y revocar varios servicios; verificar aislamiento por usuario y mensajes en español e inglés.

## 6. Predeterminado, respaldo y resolución

- [x] 6.1 Implementar selección transaccional de una conexión predeterminada y otra distinta de respaldo; verificar reemplazo, revocación y carreras concurrentes.
- [x] 6.2 Implementar normalización de errores y respaldo solo para fallo técnico, autorización expirada o cuota; verificar que seguridad, política y validación nunca disparen respaldo.
- [x] 6.3 Implementar aviso del proveedor efectivo y auditoría con lista permitida; verificar que no se registren prompts, respuestas sensibles, tokens ni claves.
- [x] 6.4 Implementar resolución con contexto mínimo de la IES activa; verificar que una conexión personal no mezcle contexto, historial ni artefactos entre instituciones.

## 7. Integraciones iniciales

- [x] 7.1 Implementar el adaptador de Microsoft 365 Copilot con verificación delegada de licencia y capacidades; verificar éxito, consentimiento bloqueado y licencia ausente con fixtures.
- [x] 7.2 Implementar el adaptador Gemini sin inferir autorización desde Google Sign-In; verificar conexión independiente y credencial inválida.
- [x] 7.3 Implementar adaptadores OpenAI, Claude y DeepSeek únicamente con mecanismos programáticos soportados; verificar que una suscripción web sin API compatible no se marque como conectada.
- [x] 7.4 Documentar requisitos y limitaciones de cada proveedor; verificar que los procedimientos de conexión y revocación coincidan con las interfaces.

## 8. Verificación integrada

- [x] 8.1 Ejecutar pruebas end-to-end de las ocho entradas, configuración bilingüe y múltiples servicios con predeterminado y respaldo; verificar todos los escenarios de las especificaciones.
- [x] 8.2 Ejecutar revisión de seguridad sobre sesiones, recuperación, MFA/passkeys, exportación, cifrado, OAuth y aislamiento; verificar que secretos y contenidos privados no salgan de los límites definidos.

## Workflow follow-up

- Archivar el cambio después de implementar y aprobar la revisión del proyecto.
- Verificar las especificaciones sincronizadas tras el archivo.

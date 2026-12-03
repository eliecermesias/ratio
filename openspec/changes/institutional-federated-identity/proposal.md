# Propuesta

## Por qué

RATIO necesita distinguir entre cuentas individuales, que pueden trabajar con varias IES, y cuentas corporativas creadas desde identidades institucionales de Microsoft o Google, que deben quedar aisladas en una sola IES. La sincronización oficial ya aporta evidencia útil para descubrir dominios, pero hoy no existe un proceso seguro para convertirla en asociaciones institucionales ni una experiencia visible para seguir una sincronización manual.

## Qué cambia

- Añadir inicio de sesión con Microsoft y Google sin retirar credenciales locales ni GitHub.
- Introducir cuentas `INDIVIDUAL` y `CORPORATE`: las primeras conservan la vinculación autodeclarada multi-IES; las segundas se crean desde un correo federado verificado y quedan limitadas a una sola IES.
- Exponer este comportamiento en Configuración > Instituciones: gestión multi-IES para la cuenta individual y consulta de la única IES asignada para la corporativa.
- Mantener separadas las cuentas de una misma persona cuando usa identidades institucionales diferentes; no se comparten datos académicos, preferencias ni integraciones entre ellas.
- Extender el ETL para extraer dominios candidatos desde sitios web, correos y otras fuentes oficiales relacionadas con la IES, conservar la procedencia y asignar un nivel de confianza.
- Activar automáticamente una relación dominio-IES en el primer inicio federado solo cuando la evidencia sea única y de confianza alta; los casos medios, contradictorios o compartidos quedan pendientes de revisión.
- Excluir dominios públicos de correo y evitar que el primer usuario obtenga privilegios administrativos o pueda reclamar libremente un dominio.
- Añadir a la sincronización manual una ejecución persistente y una vista exclusiva del superadministrador con etapas, porcentaje real, conteos, recuperación tras recargar y resultado final.
- Conservar las sincronizaciones automáticas sin interfaz de progreso en tiempo real y mantener la última copia válida ante fallos.
- No asumir acceso administrativo a tenants de Microsoft o Google ni disponibilidad de licencias de Copilot o Gemini.

## Capacidades

### Capacidades nuevas

- `institutional-identity`: Autenticación federada, modalidades de cuenta, asociación institucional mediante evidencia de dominio y aislamiento de cuentas corporativas.

### Capacidades modificadas

- `institution-management`: Descubrimiento de dominios durante el ETL, reglas diferenciadas de vinculación individual/corporativa y seguimiento visual de sincronizaciones manuales.

## Impacto

- Autenticación: Auth.js, proveedores Microsoft/Google, vinculación explícita de identidades, callbacks y sesiones JWT.
- Persistencia: modalidad de cuenta, procedencia de membresía, dominios candidatos/verificados, evidencia, confianza y progreso durable de `CatalogSyncRun`.
- Catálogo: nuevas fuentes oficiales complementarias, normalización de dominios, detección de ambigüedades y procesamiento por etapas.
- Seguridad: aislamiento por `user_id` e `institution_id`, validación de emisor/correo federado, prohibición de elevación del primer usuario y auditoría.
- Interfaz: onboarding diferenciado, entrada contextual de Instituciones y progreso tipo instalador únicamente para sincronizaciones manuales iniciadas por superadministración.
- Pruebas: cuentas individuales/corporativas, dominios únicos/ambiguos, sesiones con identidades diferentes, aislamiento entre IES y recuperación del progreso.

# Cambio: Configuración personal, multilenguaje y servicios de IA

## Por qué

RATIO necesita una configuración coherente para que cada usuario administre su perfil, idioma, accesibilidad y servicios de IA sin depender de credenciales administrativas de la IES. Las instituciones suelen proveer identidades Microsoft o Google, pero el inicio de sesión y la autorización de Copilot o Gemini son relaciones distintas; además, el usuario puede conectar ChatGPT/OpenAI, Claude, DeepSeek o más de un servicio a la vez.

## Qué cambia

- Crear un módulo de Configuración con ocho entradas protegidas: Perfil, Preferencias e idioma, Instituciones, Notificaciones, Accesibilidad, Cuenta y seguridad, Servicios de IA, y Moodle e integraciones.
- Adaptar Instituciones al tipo de cuenta: administración multi-IES para cuentas individuales y consulta de la única IES asignada para cuentas corporativas.
- Ampliar Cuenta y seguridad con métodos de acceso, contraseña local, sesiones activas, recuperación, MFA/passkeys, privacidad, exportación y desactivación sujeta a retención.
- Enlazar Moodle e integraciones con el cambio especializado `moodle-integration`, mostrando disponibilidad y conexiones por IES sin duplicar su dominio.
- Internacionalizar toda la interfaz en español de Colombia (`es-CO`) e inglés (`en`) con `next-intl`, usando español inicialmente y una preferencia persistente por usuario.
- Permitir que cada usuario conecte cero o varios servicios: Microsoft 365 Copilot, Gemini, ChatGPT/OpenAI, Claude y DeepSeek.
- Separar estrictamente los proveedores de inicio de sesión de las autorizaciones o claves utilizadas para IA.
- Permitir un servicio predeterminado global y un respaldo automático diferente.
- Usar el respaldo solo ante fallos técnicos, autenticación expirada o cuota agotada; nunca para eludir rechazos de seguridad, política o validación, y notificar al usuario.
- Mantener un catálogo global administrado por el superadministrador, sin darle acceso a credenciales personales.
- Preparar una capacidad futura `RATIO_MANAGED` para modelos operados por RATIO, sin implementarla ahora.

## Capacidades

### Capacidades nuevas

- `user-settings`: navegación completa, perfil, preferencias, multilenguaje, instituciones, notificaciones, accesibilidad, cuenta, seguridad, privacidad e integraciones.
- `user-ai-connections`: conexiones personales de IA, servicio predeterminado, respaldo seguro y custodia de secretos.

### Capacidades modificadas

- Ninguna.

## Impacto

- Afecta las ocho rutas y la navegación de Configuración, sesión, seguridad y carga de preferencias.
- Añade persistencia de ajustes, catálogo de proveedores y conexiones de IA por usuario.
- Añade catálogos `es-CO` y `en` y formateo localizado de fechas, números, errores y accesibilidad.
- Requiere cifrado, rotación de llaves, auditoría segura y adaptadores por proveedor.
- No presupone acceso a tenants de las IES ni convierte el inicio de sesión Microsoft/Google en autorización de IA.

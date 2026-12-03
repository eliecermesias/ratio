# Diseño: Configuración personal, multilenguaje y servicios de IA

## Contexto

El módulo actual es una demostración y no persiste ajustes completos ni conexiones de IA. Las IES suelen entregar cuentas Microsoft o Google, pero RATIO no controla sus tenants. La solución debe admitir servicios provistos por la institución y servicios personales adicionales, manteniendo aislamiento entre usuarios e instituciones.

## Objetivos / No objetivos

**Objetivos**

- Configuración personal protegida y persistente.
- Navegación completa hacia instituciones, seguridad, privacidad y Moodle sin duplicar sus dominios especializados.
- Interfaz completa en `es-CO` y `en`.
- Varias conexiones personales de IA con una predeterminada y un respaldo.
- Separación entre autenticación y autorización de IA.
- Secretos cifrados, revocables y no visibles para administradores.

**No objetivos**

- Obtener acceso administrativo a tenants de las IES.
- Suponer que una licencia de interfaz ofrece una API utilizable.
- Implementar un modelo propio o servicio `RATIO_MANAGED` en esta fase.
- Permitir respaldo para eludir controles de seguridad o política.

## Decisiones

### 1. Rutas anidadas y catálogo único

Configuración tendrá ocho rutas estables: `perfil`, `preferencias`, `instituciones`, `notificaciones`, `accesibilidad`, `cuenta-seguridad`, `servicios-ia` y `moodle-integraciones`. Un catálogo tipado generará navegación, títulos, orden, disponibilidad y autorización para evitar divergencias.

Las rutas Instituciones y Moodle actuarán como fachadas: reutilizarán respectivamente `institutional-federated-identity`/pertenencias y `moodle-integration`. Si una capacidad aún no está desplegada, la ruta mostrará un estado localizado y no una navegación rota.

### 2. Ajustes normalizados por identidad

`UserPreference` conservará locale, accesibilidad, notificaciones y contexto inicial. Las mutaciones derivarán siempre `userId` de la sesión y validarán la IES preferida contra pertenencias actuales.

### 3. Internacionalización con next-intl

Se usará `next-intl` en App Router con catálogos tipados `es-CO` y `en`. `es-CO` será el valor inicial; tras autenticación prevalecerá la preferencia persistida. Fechas, números, estados, errores y atributos accesibles usarán el locale resuelto. Una prueba exigirá paridad de claves para impedir despliegues incompletos.

### 4. Lecturas de servidor y mutaciones delgadas

Server Components cargarán datos con locale resuelto. Server Actions validarán entrada, llamarán servicios de dominio y devolverán códigos de mensaje traducibles, no texto fijo ni errores internos.

### 5. Autenticación separada de conexiones de IA

`Account` de Auth.js representa cómo ingresa el usuario. `UserAiConnection` representa una autorización para ejecutar IA. Compartir proveedor o correo no enlaza automáticamente ambos objetos ni concede acceso a Copilot o Gemini.

### 5A. Seguridad y privacidad con verificación reforzada

La sección Cuenta y seguridad reunirá métodos de acceso, sesiones, contraseña local, recuperación, MFA/passkeys, exportación y desactivación. Las operaciones sensibles exigirán autenticación reciente o un segundo factor. Las sesiones mostrarán solo dispositivo aproximado, creación y última actividad; no se conservará ubicación precisa.

La desactivación será lógica y revocará sesiones, secretos y conexiones utilizables. Los datos académicos o de auditoría sujetos a retención no se borrarán silenciosamente; se informará al titular y se aplicarán anonimización o eliminación cuando la política lo permita.

### 6. Catálogo global y conexiones personales

`AiProviderDefinition` describe proveedor, métodos compatibles, capacidades y disponibilidad global. `UserAiConnection` pertenece a un usuario y referencia un secreto opaco. Los tipos iniciales serán `MICROSOFT_COPILOT`, `GOOGLE_GEMINI`, `OPENAI`, `ANTHROPIC_CLAUDE` y `DEEPSEEK`; `RATIO_MANAGED` queda reservado.

El superadministrador puede habilitar adaptadores globales, pero no leer, probar ni utilizar credenciales personales.

### 7. Adaptadores por capacidad real

Cada adaptador declara OAuth delegado, clave API, renovación, modelos y prueba segura. Copilot deberá verificar autorización delegada, licencia y política del tenant; Gemini no se deducirá del inicio de sesión Google. Para ChatGPT/OpenAI y otros proveedores se habilitarán únicamente mecanismos programáticos oficialmente soportados; una suscripción web por sí sola no se presentará como conexión válida.

### 8. Custodia de secretos reemplazable

Un límite `SecretStore` cifrará tokens y claves con envelope encryption, versión de llave y rotación. La base guardará solo referencia opaca y metadatos mínimos. Ningún secreto aparecerá en props, respuestas, logs, auditoría o telemetría.

### 9. Predeterminado y respaldo atómicos

El usuario tendrá `defaultAiConnectionId` y `fallbackAiConnectionId`, ambos opcionales, propios, disponibles y distintos. El cambio se realizará en transacción y la revocación limpiará las referencias afectadas.

### 10. Clasificación estricta para respaldo

El resolver normalizará fallos en `TECHNICAL`, `AUTH_EXPIRED`, `QUOTA`, `SAFETY`, `POLICY`, `VALIDATION` y `USER_INPUT`. Solo las tres primeras categorías habilitan el respaldo. El usuario será informado cuando cambie el proveedor y la auditoría registrará el motivo sin contenido privado.

### 11. Contexto mínimo y aislamiento institucional

Los módulos entregarán un contexto ya autorizado para la IES activa. El resolver no ampliará acceso y aplicará minimización antes de invocar al proveedor. Una misma conexión personal puede utilizarse en IES autorizadas, pero los prompts, historiales y artefactos nunca se comparten entre ellas.

## Riesgos / Compensaciones

- Las capacidades comerciales cambian por proveedor: adaptadores y feature flags reducen acoplamiento.
- OAuth delegado puede ser bloqueado por la IES: se mostrará un estado explicativo y no se requerirá acceso de administrador.
- Dos idiomas aumentan mantenimiento: catálogos tipados y pruebas de paridad lo hacen visible en CI.
- El respaldo puede producir respuestas distintas: se informa proveedor efectivo y se prohíbe en rechazos normativos.
- Cifrado local eleva responsabilidad operativa: `SecretStore` permitirá migrar posteriormente a KMS o bóveda administrada.

## Plan de migración

1. Añadir preferencias, catálogo y conexiones sin activar consumidores.
2. Incorporar `next-intl`, catálogos y selector de idioma, manteniendo `es-CO` como fallback.
3. Activar conexiones por proveedor mediante flags y pruebas de capacidad.
4. Activar resolución predeterminada y luego respaldo seguro.
5. La reversión deshabilita adaptadores y conserva datos cifrados; nunca revierte a credenciales en texto claro.


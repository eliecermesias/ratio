# Conectar servicios de IA en RATIO

RATIO permite que cada usuario conecte credenciales propias. El superadministrador controla qué proveedores aparecen disponibles, pero no puede consultar las claves personales. Las claves se prueban contra el servicio, se guardan cifradas y se eliminan del almacén de RATIO al revocar la conexión.

## Proveedores disponibles por clave API

| Servicio | Credencial necesaria | Aclaración |
| --- | --- | --- |
| Gemini | Clave de Gemini API creada en Google AI Studio | Iniciar sesión con Google en RATIO solo autentica al usuario; no concede acceso a Gemini API. [Guía de Gemini API](https://ai.google.dev/gemini-api/docs/get-started) |
| OpenAI | Clave de OpenAI API | Una suscripción a ChatGPT no incluye ni reemplaza una clave de API; la plataforma API tiene facturación y administración propias. [Plataforma API de OpenAI](https://platform.openai.com/overview) |
| Claude | Clave de Anthropic API | Un plan de Claude web no equivale a acceso de API. Las credenciales se administran en la consola de Anthropic. [Inicio de Anthropic API](https://docs.anthropic.com/en/api/getting-started) |
| DeepSeek | Clave de DeepSeek API | RATIO usa autenticación Bearer y las rutas API oficiales. [Autenticación de DeepSeek](https://api-docs.deepseek.com/api/deepseek-api/) |

La clave se envía desde el servidor de RATIO directamente al host oficial del proveedor para validar modelos y generar texto. RATIO no admite hosts personalizados para estas conexiones. No se incluye la clave en la URL, auditorías, prompts ni mensajes de interfaz. El proveedor puede cobrar según su plan y consumo; revisa su consola antes de compartir contenido institucional.

## Conectar, reemplazar y revocar

1. En **Configuración → Servicios de IA**, elige un proveedor habilitado.
2. Pega una clave API vigente y selecciona **Probar y conectar**. RATIO verifica que el proveedor la acepte y que exponga al menos un modelo de texto.
3. Para cambiar la clave, usa **Reemplazar clave API**. La clave anterior se elimina del almacén cifrado de RATIO al guardar la nueva.
4. **Revocar conexión** elimina la credencial guardada en RATIO y borra cualquier selección predeterminada o de respaldo que la use.
5. Para invalidar la clave también ante el proveedor, elimínala o rótala en la consola de dicho servicio. La revocación local no puede revocar una credencial en una cuenta externa.

## Microsoft 365 Copilot Chat (beta de pruebas)

El inicio de sesión habitual con Microsoft en RATIO no conecta Copilot. Se agregó un flujo OAuth delegado separado con PKCE para la API de Microsoft 365 Copilot Chat. La conexión prueba el acceso creando una conversación vacía; cada ejecución crea otra conversación, envía el prompt sin habilitar grounding web y no guarda el historial en RATIO.

**El adaptador está desactivado por defecto y el código bloquea su uso en producción.** Microsoft declara que la API `/beta` está sujeta a cambios y no admite aplicaciones de producción. Se necesita una licencia Microsoft 365 Copilot asignada a cada usuario. La conexión verifica licencia y acceso intentando crear una conversación, porque el API no ofrece una verificación de licencia independiente para este flujo. [API de Chat y estado beta](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/api/ai-services/chat/copilotroot-post-conversations) · [Licencia y requisitos](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/api/ai-services/chat/overview) · [Seguridad y permisos delegados](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/copilot-apis-security-authentication)

### Configuración de desarrollo

1. Registra una aplicación Entra de tipo **Web** para cuentas de trabajo o escuela y registra exactamente `http://localhost:3000/api/ai/copilot/callback` como URI de retorno.
2. Configura `MICROSOFT_COPILOT_CLIENT_ID`, `MICROSOFT_COPILOT_CLIENT_SECRET` y `MICROSOFT_COPILOT_REDIRECT_URI` en el entorno local.
3. Establece `RATIO_COPILOT_CHAT_API_PREVIEW_ENABLED=true`, reinicia la aplicación y habilita Copilot desde el catálogo con el superadministrador.
4. Cada docente inicia el consentimiento individual. La API requiere estos permisos delegados: `Sites.Read.All`, `Mail.Read`, `People.Read.All`, `OnlineMeetingTranscript.Read.All`, `Chat.Read`, `ChannelMessage.Read.All` y `ExternalItem.Read.All`. La institución puede exigir aprobación administrativa; RATIO no controla sus políticas ni puede conceder ese consentimiento.

El primer chequeo crea una conversación vacía en el tenant. Los prompts posteriores se envían a Microsoft y quedan sujetos a las políticas de acceso, auditoría y retención del tenant. No conectes datos reales o sensibles desde el entorno de prueba. Al revocar en RATIO se eliminan localmente los tokens cifrados y las selecciones de respaldo/predeterminado; la revocación de consentimiento también debe hacerse en la cuenta o tenant Microsoft.

## Respaldo y contexto

El respaldo se intenta únicamente tras fallos técnicos, credenciales vencidas o límites de cuota. Rechazos de seguridad, política o validación no se reintentan con otro proveedor. Las auditorías guardan el proveedor efectivo y la categoría del fallo, nunca el prompt, la respuesta ni las credenciales.

Cuando hay una IES activa y autorizada, RATIO solo añade su nombre como contexto institucional mínimo. No combina historial ni artefactos de otras IES en esta capa de ejecución.

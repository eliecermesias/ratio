# Avance de implementación: module-configuration

**Progreso:** 30/30 tareas (100%)

`██████████████████████████████`

**Cambio relacionado:** `institutional-federated-identity` — 22/22 tareas (100%).

## Última tarea completada: adaptador beta de Microsoft 365 Copilot

- Flujo OAuth delegado work/school con PKCE, `state` firmado y ligado a la sesión y usuario de RATIO, callback y renovación de tokens.
- Tokens cifrados en `SecretStore`; revocación usa el flujo común y borra secreto y selecciones.
- Verifica licencia/capacidad intentando crear una conversación vacía. Clasifica consentimiento bloqueado y licencia ausente; esos errores no activan respaldo.
- Envía prompts a Copilot Chat API beta con grounding web deshabilitado. No guarda prompts, respuestas ni conversaciones en RATIO.
- Feature flag desactivada por defecto; código impide habilitar o ejecutar el adaptador en producción. Catálogo global sigue desactivado.
- La interfaz advierte sobre API beta, licencia, permisos delegados requeridos, posible aprobación del tenant y la conversación vacía que se crea al comprobar acceso.
- Configuración documentada en `docs/ai-provider-connections.md` y `.env.example`.

## Verificación

- `npm test` pasó: unitarias, integración e interfaz.
- `npx tsc --noEmit` pasó.
- `npm run build` pasó y registró las rutas OAuth `/api/ai/copilot/connect` y `/api/ai/copilot/callback`.
- 11 pruebas focalizadas de Copilot/admin pasaron, con fixtures para éxito, refresh, consentimiento bloqueado y licencia ausente.
- `prisma migrate status` confirma 26 migraciones aplicadas y base de datos al día. La migración del adaptador deja Copilot desactivado.

## Límite de la verificación

No se ejecutó OAuth real contra un tenant institucional: requiere registrar/configurar una aplicación Entra, aprobación de sus permisos delegados y una cuenta con licencia Microsoft 365 Copilot. Microsoft marca Chat API como beta y no admite su uso en producción; el código conserva ese bloqueo.

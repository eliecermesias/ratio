# Verificación de `ratio-platform-philosophy`

Fecha: 2026-12-10

## Evidencia automatizada

- `npm run test:unit`: 102/102 pruebas correctas.
- `npm run test:integration`: 26/26 pruebas correctas.
- `npm run test:interface`: 26/26 pruebas correctas.
- `npx tsc --noEmit`: correcto.
- `npm run lint`: correcto.
- `openspec validate ratio-platform-philosophy --type change --strict`: válido.

## Conciliación académica

Se ejecutó la conciliación idempotente para las IES 421 (USC) y 685 (USB), con respaldo PostgreSQL previo a la repetición en:

`/tmp/ratio-platform-philosophy-j3ivYo/database-before-rerun.backup`

Resultado reportado:

| IES | Facultades configuradas | Programas clasificados | Sin asignación |
| ---: | ---: | ---: | ---: |
| 421 | 7 | 169 | 0 |
| 685 | 6 | 106 | 0 |

La operación fue idempotente. Los conteos del catálogo quedaron en 169 y 106, respectivamente, y la consulta de duplicados por código SNIES no devolvió filas. No se crearon programas ni se alteraron registros oficiales; únicamente se completó la relación de facultad.

## Enforcement y rollback

El modo normal es `ENFORCE` y rechaza por defecto las acciones sin responsabilidad, asignación vigente o rol de plataforma, dejando auditoría de la decisión. Para una migración controlada en un entorno no productivo puede establecerse `RATIO_AUTH_ENFORCEMENT_MODE=SHADOW`; este modo registra la denegación y la autorización provisional, pero está bloqueado automáticamente en producción. El rollback operativo consiste en retirar la variable o establecer `ENFORCE`, reiniciar el proceso y verificar las auditorías; no restaura permisos implícitos en producción.

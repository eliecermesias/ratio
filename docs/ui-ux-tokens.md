# Tokens UI/UX de RATIO

La interfaz usa Tailwind CSS 4 con tokens semánticos definidos en `src/app/globals.css` mediante `@theme`.

| Rol | Token | Uso |
|---|---|---|
| Acción principal | `primary` / `primary-strong` | CTA principal, enlaces activos |
| Superficie | `surface` / `surface-muted` | Cards, formularios y fondos suaves |
| Contenido | `content` / `content-muted` | Texto principal y secundario |
| Borde | `border` | Separadores y campos |
| Foco | `focus` | Indicador `focus-visible` |
| Estado | `danger`, `success`, `warning` | Feedback con texto o icono adicional |

## Reglas de uso

- El cuerpo usa 16 px; las etiquetas usan 12–14 px y los captions solo información no esencial.
- Inputs y botones principales tienen mínimo 44 px de alto.
- El foco de teclado usa un contorno de 2 px con offset de 3 px.
- Los pares de texto funcional deben cumplir al menos 4.5:1; los controles no textuales que comunican estado, 3:1.
- Las interfaces densas deben reflowar en móvil; no se debe ocultar información esencial por truncamiento.
- `prefers-reduced-motion` debe conservar el significado del estado sin animación decorativa.

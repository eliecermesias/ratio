# Matriz responsive UI/UX

Fecha: 2026-12-03  
Cambio: `ajuste-diseno-ui-ux`  
Skill: `ui-ux-pro-max`

## Contrato de breakpoints

| Token | Viewport | Intención |
| --- | ---: | --- |
| `sm` | 375 px | teléfono pequeño, una columna, drawer cerrado |
| `md` | 768 px | tablet, tarjetas y formularios reflow |
| `lg` | 1024 px | escritorio compacto, sidebar disponible |
| `xl` | 1440 px | escritorio amplio, contenedor hasta 1440 px |

Los tokens están definidos en `@theme` de `src/app/globals.css`. El dashboard usa `min-width: 0`, contenedor máximo de 1440 px y layouts que priorizan el viewport estrecho antes de ampliar columnas.

## Checks automatizados ejecutados

| Check | Resultado | Evidencia |
| --- | --- | --- |
| 375 px: reglas móviles y drawer | Aprobado estáticamente | `ui-ux-accessibility.test.ts` |
| 768 px: reflow y header compacto | Aprobado estáticamente | `smoke.test.ts`, CSS responsive |
| 1024 px: sidebar/escritorio compacto | Aprobado estáticamente | tokens y layout dashboard |
| 1440 px: contenedor máximo | Aprobado estáticamente | `max-width: 1440px` |
| Teclado/foco | Aprobado por tests estáticos | focus-visible, Escape, ARIA |
| Reduced motion | Aprobado por CSS/test | `prefers-reduced-motion` |
| Light/dark | Aprobado por tokens existentes | `globals.css` |

## Excepción runtime

La observación visual interactiva no pudo ejecutarse en este entorno: el intento de levantar el servidor dentro del sandbox falló con `listen EPERM`; fuera del sandbox el servidor inició en `http://localhost:3001`, pero el host de navegador no estuvo disponible para inspeccionar la interfaz. Por ello, esta matriz distingue evidencia estática de evidencia visual runtime y no afirma una comprobación manual que no se pudo observar.

## Criterios de aceptación

- No se introducen cambios de API, datos ni permisos.
- La navegación móvil permanece dentro del viewport.
- Las tablas densas usan tarjetas/disclosure cuando el ancho no permite columnas.
- Los controles principales conservan foco visible y target táctil mínimo.
- El zoom 200% debe revisarse nuevamente cuando exista navegador controlable.


# Auditoría UI/UX y accesibilidad — RATIO

Fecha: 2026-12-03  
Stack revisado: Next.js 15, React 19, Tailwind CSS 4 (`@import "tailwindcss"`) y CSS global en `src/app/globals.css`.

## Alcance y método

- Revisión estática de `src/app`, componentes compartidos y `src/app/globals.css`.
- Búsqueda guiada con `ui-ux-pro-max` para accesibilidad, contraste, foco, formularios y buenas prácticas de `html-tailwind`.
- Cálculo de contraste WCAG de pares de color encontrados en el CSS.
- Se intentó levantar la aplicación para revisar el runtime, pero el sandbox bloqueó el binding de Next en `0.0.0.0:3000` y `127.0.0.1:3100`; no se pudo hacer inspección visual ni probar login en navegador. Los hallazgos de abajo son verificables en código, y los puntos marcados como “validar en runtime” requieren una pasada visual posterior.

## Resumen ejecutivo

La base tiene buenas decisiones de accesibilidad: labels explícitos en formularios, `autocomplete`, `aria-current`, varios `aria-label`, `aria-live`, `prefers-reduced-motion`, controles de 44–46 px en configuración y navegación responsive. El principal problema es la falta de un sistema visual unificado: el proyecto importa Tailwind, pero la mayoría de la UI está implementada con más de 2.700 líneas de CSS global, colores hex repetidos y tamaños muy pequeños.

Prioridad recomendada:

1. Restaurar un foco visible global y corregir los `outline: none`.
2. Subir tipografía funcional de 9–12 px a un mínimo de 14 px; 16 px para cuerpo en móvil.
3. Consolidar colores semánticos en tokens Tailwind v4 y eliminar grises de bajo contraste.
4. Revisar dashboard y autenticación en 375 px, 768 px y escritorio con teclado.
5. Convertir estados, tablas, progreso y badges para que no dependan solo del color.

## Hallazgos detallados

### P0 — Accesibilidad: foco de teclado inconsistente

**Evidencia:** `src/app/globals.css:809`, `:863`, `:1017`, `:2262` y `:867` eliminan el outline con `outline: none`. Algunos formularios agregan una sombra azul, pero no existe una regla global para enlaces, botones, inputs, `summary` y controles de navegación. En `:867`, los botones del autocompletado también usan `outline: none`.

**Riesgo:** usuarios de teclado pueden perder la posición actual; el anillo puede desaparecer en superficies claras o tener contraste insuficiente.

**Mejora Tailwind sugerida:** añadir una utilidad base consistente y usarla en todos los controles:

```css
@theme {
  --color-focus: #0b63ce;
}

@layer base {
  :where(a, button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])):focus-visible {
    @apply outline-2 outline-offset-2 outline-focus;
  }
}
```

Eliminar los `outline-none` salvo que exista el mismo tratamiento en `focus-visible`, no solo en `:focus`.

### P0 — Contraste insuficiente en texto secundario y metadatos

Ratios calculados contra blanco:

| Color encontrado | Uso observado | Ratio | Resultado |
|---|---|---:|---|
| `#95a1b2` | texto legal/auxiliar de auth | 2.62:1 | Falla AA |
| `#7a889c` | texto de cambio de auth | 3.60:1 | Falla AA |
| `#718096` | estados/steps | 4.02:1 | Falla AA |
| `#657a93` | navegación secundaria | 4.41:1 | Falla AA por poco |
| `#7c8da1` | metadatos de catálogo | 3.40:1 | Falla AA |
| `#aab5c1` | estado deshabilitado | 2.08:1 | Falla AA; revisar contexto |

**Mejora:** usar tokens con pares documentados. Como mínimo, reemplazar texto funcional por `text-slate-600`/`text-slate-700` en fondos claros y por `text-slate-200`/`text-slate-300` en dark mode. No usar `text-slate-400` para información necesaria.

### P1 — Jerarquía tipográfica demasiado comprimida

**Evidencia:** `globals.css` contiene 55 declaraciones de `font-size: 11px`, 43 de 12 px, 42 de 10 px, 17 de 9 px y 6 de 8 px. En dashboard y catálogo se usan textos de 9–12 px para descripciones, tabla, badges y navegación.

**Riesgo:** baja legibilidad, peor zoom, mayor carga cognitiva y problemas en pantallas pequeñas.

**Mejora Tailwind:** definir una escala semántica y limitar el uso de `text-[9px]`/`text-[10px]` a datos puramente auxiliares:

```css
@theme {
  --text-body: 1rem;
  --text-body-sm: .875rem;
  --text-label: .75rem;
  --text-caption: .6875rem;
}
```

Uso recomendado: cuerpo `text-body leading-6`, labels `text-body-sm font-medium`, captions solo para fechas/códigos. En móvil, mantener cuerpo en 16 px.

### P1 — Colores sin tokens semánticos

**Evidencia:** `--navy`, `--blue`, `--muted`, `--line`, `--surface`, más numerosos hex inline como `#3073ad`, `#657a93`, `#71849a` y colores dark duplicados en `:root[data-theme="dark"]` y `:root:not([data-theme])`.

**Riesgo:** ajustes de contraste y dark mode se vuelven frágiles; la misma intención visual recibe tonos distintos según pantalla.

**Mejora Tailwind v4:** declarar tokens semánticos una sola vez y mapear tema claro/oscuro:

```css
@theme {
  --color-primary: #1769aa;
  --color-primary-strong: #10568e;
  --color-surface: #ffffff;
  --color-surface-muted: #f4f8fd;
  --color-content: #0b1d3a;
  --color-content-muted: #53627b;
  --color-border: #dfe8f4;
  --color-danger: #a42e2e;
  --color-success: #176c49;
}
```

Luego preferir `bg-surface text-content border-border` y variantes semánticas, en lugar de hex por componente.

### P1 — Iconos y emojis mezclan lenguajes visuales

**Evidencia:** el dashboard muestra `👋` en `src/app/dashboard/dashboard.tsx`, mientras el resto usa Heroicons/SVG. También hay flechas y símbolos de texto (`→`, `⌄`, `•`) usados como affordances.

**Mejora:** mantener iconos SVG de Heroicons con tamaño y stroke consistentes. Si la mano forma parte del tono de marca, dejarla como contenido decorativo con `aria-hidden="true"`; para controles, usar icono SVG + nombre accesible visible o `aria-label`.

### P1 — Autocompletado y overlays necesitan estados de teclado más claros

**Evidencia:** `institution-catalog-grid.tsx` usa `role="combobox"`, `role="listbox"` y `role="option"`, pero el teclado solo gestiona `Escape`; no se observan flechas arriba/abajo, `aria-activedescendant` ni anuncio de opción activa.

**Mejora:** implementar navegación con `ArrowDown`, `ArrowUp`, `Enter` y `Escape`; mantener un índice activo, exponer `aria-activedescendant` y asegurar que la opción seleccionada tenga foco/estilo que no dependa solo del hover.

### P1 — Dashboard con demasiadas acciones primarias simultáneas

**Evidencia:** la sección “Acciones rápidas” muestra cuatro botones con el mismo peso visual (`quick-blue`, `quick-purple`, `quick-orange`, `quick-teal`) y el banner de IA agrega otra acción destacada.

**Riesgo:** la pantalla no comunica qué tarea es prioritaria.

**Mejora:** dejar una CTA primaria por sección (`bg-primary`), convertir las demás en `variant="secondary"`/`ghost`, y reservar el color para estado o categoría, no para competir por atención.

### P2 — Responsividad depende de muchos breakpoints locales

**Evidencia:** hay breakpoints en 520, 560, 600, 620, 640, 680, 800, 820, 850, 1040, 1065, 1100 y 1200 px. Varias reglas cambian tamaños y grids de manera independiente.

**Riesgo:** estados intermedios difíciles de predecir y posibles saltos en tablet/landscape.

**Mejora Tailwind:** consolidar en `sm`, `md`, `lg`, `xl` y usar `grid-cols-1 md:grid-cols-2 xl:grid-cols-4`, `min-h-dvh`, `max-w-7xl`, `px-4 sm:px-6 lg:px-8`. Validar expresamente 375 × 812, 768 × 1024, 1024 × 768 y 1440 px.

### P2 — Tablas con scroll horizontal sin alternativa móvil

**Evidencia:** `.ai-connections-table { min-width: 760px; }` dentro de `.ai-table-wrap { overflow-x: auto; }`.

**Mejora:** en móvil, convertir filas en tarjetas (`md:table` / `max-md:block`) o presentar solo columnas esenciales con un disclosure para el detalle. Si se conserva scroll, añadir nombre accesible y señal visible de desplazamiento.

### P2 — Estados de error/éxito no siempre ofrecen recuperación

**Evidencia:** hay `role="alert"` y `role="status"`, lo cual es positivo, pero el patrón general no garantiza acción de recuperación ni resumen de errores para formularios con múltiples campos.

**Mejora:** añadir `aria-describedby` a cada campo inválido, mensaje junto al campo con causa y solución, y un resumen enfocable al enviar cuando existan varios errores. Para timeouts, incluir “Reintentar”.

### P2 — Movimiento y layout shift

**Evidencia:** varios hover aplican `transform: translateY(...)`; el modal de programa usa `max-height: min(88vh, 900px)`; existe `prefers-reduced-motion`, pero solo cubre reglas concretas y no una política global de transiciones.

**Mejora:** centralizar duraciones (`duration-150`, `duration-200`), animar solo transform/opacity, agregar `motion-reduce:transition-none motion-reduce:transform-none` a componentes interactivos y reservar dimensiones de imágenes/slots async con `aspect-*` o `min-h-*`.

### P3 — Dark mode duplicado y no completamente tokenizado

**Evidencia:** el CSS mantiene bloques paralelos para `data-theme="dark"` y `:root:not([data-theme])`, con valores repetidos.

**Mejora:** aplicar clase/atributo de tema en un único selector de tokens y dejar que los componentes consuman tokens; verificar contraste de texto, bordes y estados en ambos temas por separado.

## Lista priorizada de mejoras Tailwind CSS

1. Crear tokens semánticos en `@theme` para contenido, superficie, borde, primary, danger, success y focus.
2. Añadir foco global con `focus-visible:outline-2 outline-offset-2` y retirar `outline-none` sin reemplazo.
3. Normalizar controles a `min-h-11` o `min-h-12`, `px-3`, `rounded-lg`, `text-base` para inputs móviles.
4. Reemplazar grises auxiliares por `text-slate-600/700` y validar todos los pares funcionales a 4.5:1.
5. Reducir clases arbitrarias de 8–12 px y reservar `text-xs` para captions no esenciales.
6. Establecer layout `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` y spacing basado en `gap-2/4/6/8`.
7. Usar `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4` para métricas y acciones, evitando breakpoints ad hoc.
8. Definir variantes de botones (`primary`, `secondary`, `ghost`, `danger`) en un solo componente.
9. Añadir `disabled:cursor-not-allowed disabled:opacity-50` y feedback de carga consistente.
10. Añadir `motion-reduce:*` a hover, flip card, spinner, tooltip y transiciones.
11. Convertir tablas densas a tarjetas en móvil o incluir disclosure accesible por fila.
12. Usar `overflow-wrap:anywhere`/`break-words` para dominios, URLs, nombres institucionales y códigos largos.
13. Mantener `aria-current`, `aria-expanded`, `aria-selected` sincronizados con estados visuales y de teclado.
14. Sustituir emojis/símbolos estructurales por Heroicons y ocultar iconos decorativos con `aria-hidden`.
15. Documentar una matriz de pruebas: teclado completo, zoom 200%, prefers-reduced-motion, dark/light, 375 px y landscape.

## Criterios de aceptación para una siguiente iteración

- Ningún control interactivo pierde foco visible al navegar con Tab.
- Texto normal y estados funcionales cumplen 4.5:1; bordes/controles no textuales cumplen 3:1 cuando transmiten estado.
- Cuerpo de texto mínimo de 16 px en móvil; no hay información esencial en 9–11 px.
- La pantalla principal tiene una sola CTA primaria por sección.
- El autocompletado es operable con teclado y anuncia la opción activa.
- No hay scroll horizontal accidental en 375 px; las tablas tienen alternativa usable.
- Con zoom 200% y reduced motion el contenido sigue siendo operable y no se corta.


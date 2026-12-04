# Auditoría UI/UX actualizada — RATIO

Fecha: 2026-12-03  
Cambio evaluado: `ajuste-diseno-ui-ux`  
Auditoría base: [auditoria-ui-ux-tailwind.md](./auditoria-ui-ux-tailwind.md)

## Alcance y evidencia

- Revisión estática posterior a la implementación con `ui-ux-pro-max`.
- Búsquedas específicas para tokens Tailwind, foco, autocompletado, responsive, formularios, recuperación de errores y navegación intuitiva.
- `npm run test:interface`: 5 suites, 5 pasaron.
- `openspec validate "ajuste-diseno-ui-ux" --type change --strict`: válido.
- `next build`: compilación optimizada completada; el sandbox cortó el proceso durante lint/type-check extendido.
- No fue posible ejecutar una inspección visual real ni una prueba manual de teclado porque el entorno bloquea el binding local del servidor y no expone navegador controlable.

## Comparación con la auditoría anterior

| Área | Antes | Estado actual | Evaluación |
|---|---|---|---|
| Foco de teclado | Selectores con `outline: none` y sin regla global | Regla global `:focus-visible`, `scroll-padding`, skip link y pruebas estáticas | Mejorado; falta validación visual real |
| Tokens de color | Hex repetidos y variables no semánticas | Tokens Tailwind `primary`, `surface`, `content`, `border`, `focus`, estados | Mejorado en la base; quedan colores legacy por migrar |
| Contraste | Varios pares bajo AA: 2.08–4.41:1 | Se corrigieron auth, metadatos de catálogo y navegación dinámica más visibles | Mejorado parcialmente; requiere medición completa en dark mode |
| Tipografía | Cuerpo de 15 px y muchos textos de 8–11 px | Cuerpo global 16 px, inputs 16 px, labels auth 12 px, documentación de escala | Mejorado; módulos internos aún tienen captions muy pequeños |
| Autocompletado | Solo Escape; sin opción activa | ArrowUp/Down, Enter, Escape, `aria-activedescendant`, opción activa | Mejorado significativamente |
| Iconografía | Emoji `👋` en dashboard y símbolos estructurales | Emoji eliminado del saludo; iconos SVG existentes preservados | Mejorado; revisar flechas/símbolos restantes en runtime |
| CTA del dashboard | Cuatro botones con peso cromático similar | Una CTA azul primaria y secundarias neutras | Mejorado |
| Tablas móviles | Tabla IA con `min-width` y scroll horizontal | Filas IA se convierten en tarjetas con `data-label` hasta 600 px | Mejorado para IA; otras tablas aún requieren revisión |
| Reduced motion | Reglas parciales | Override global más reglas existentes | Mejorado; falta prueba real con preferencia activa |
| Proceso OpenSpec | Regla no formalizada | Regla añadida en `openspec/config.yaml` y en la spec | Mejorado y persistente |

## Resultado actual por prioridad

### P0 — Foco y operabilidad

Estado: **parcialmente resuelto**.

Se añadió foco global de 2 px con offset de 3 px para enlaces, botones, campos, `summary` y elementos enfocables. También se añadió “Saltar al contenido principal” y `scroll-padding-top`.

Pendiente: confirmar que ningún componente de modal o menú cubra el foco en navegador real y revisar el orden de tabulación en cada ruta.

### P0 — Contraste

Estado: **parcialmente resuelto**.

Se añadieron tokens semánticos y se oscurecieron textos secundarios importantes. Sin embargo, el CSS aún contiene numerosos captions de 8–10 px y tonos legacy en módulos académicos, badges y tablas. No se puede declarar cumplimiento global AA hasta medir todos los pares compuestos en ambos temas.

### P1 — Jerarquía y legibilidad

Estado: **mejorado, no terminado**.

El cuerpo global pasó a 16 px y los controles de autenticación/catálogo ahora respetan tamaños más legibles. La densidad sigue siendo alta en submódulos y metadatos institucionales; conviene migrar esos tamaños a roles semánticos de `caption` y reservarlos para contenido no esencial.

### P1 — Autocompletado

Estado: **resuelto en el catálogo institucional principal**.

Ahora la caja expone `aria-activedescendant`, anuncia listbox, permite flechas, Enter y Escape, y aplica estilo de opción activa. El autocompletado de programas dentro del diálogo todavía usa un patrón más simple y debe alinearse en una iteración posterior.

### P1 — Intuición del dashboard

Estado: **mejorado**.

La jerarquía es más clara: saludo y contexto arriba, módulos académicos después, métricas, acciones rápidas y paneles. La primera acción visual ahora destaca sobre las demás.

Riesgos restantes:

- “Crear sesión”, “Generar material IA”, “Registrar calificaciones” y “Ver analítica” siguen siendo botones sin flujo observable en el código revisado; para el usuario pueden parecer acciones disponibles aunque todavía sean demostrativas.
- El dashboard concentra módulos, métricas, acciones, clases, cursos y banner IA; un usuario nuevo puede necesitar una guía inicial o reducir el número de bloques visibles.
- Los nombres de módulos (`CurricIA`, `PlaneaIA`, etc.) son distintivos pero no siempre explican la tarea que resuelven.

### P2 — Responsive

Estado: **parcialmente resuelto**.

La tabla de conexiones IA tiene presentación tipo tarjeta móvil y las acciones rápidas pasan a una columna en pantallas estrechas. La hoja global todavía mantiene muchos breakpoints históricos, por lo que no se ha completado la consolidación en `sm`/`md`/`lg`/`xl`.

### P2 — Formularios y errores

Estado: **parcialmente resuelto**.

Hay labels, estados `disabled`, `role="alert"` y `role="status"` en varios formularios. Falta un patrón transversal de resumen enfocable con `aria-describedby` para errores campo por campo, especialmente en formularios complejos.

## Evaluación de facilidad e intuición

### Calificación heurística actual: 6.5/10

Es una valoración estática, no una prueba con usuarios reales. La aplicación tiene estructura reconocible y navegación con labels, pero todavía mezcla una capa demostrativa con acciones que aparentan estar listas para usar.

| Dimensión | Puntuación | Lectura |
|---|---:|---|
| Encontrar el siguiente paso | 7/10 | Onboarding y CTA principal son claros |
| Comprender la navegación | 7/10 | Sidebar, breadcrumb y enlaces tienen nombres; hay bastante profundidad |
| Entender qué hace cada módulo | 6/10 | Los nombres de marca requieren descripciones y contexto |
| Completar formularios | 7/10 | Labels y feedback existen; faltan resúmenes de errores consistentes |
| Confianza en estados | 6/10 | Hay estados de carga/éxito, pero la cobertura no es uniforme |
| Uso en móvil | 6/10 | Mejoró la tabla IA; quedan tablas y densidad por validar |
| Accesibilidad por teclado | 7/10 | Foco y autocomplete mejoraron; faltan pruebas runtime |

## Recomendaciones para subir a 8/10

1. Hacer que cada CTA del dashboard tenga una ruta real, estado “próximamente” explícito o desaparecerla hasta estar disponible.
2. Añadir una descripción corta orientada a tarea en cada módulo: “Diseña el currículo”, “Planea clases”, “Evalúa resultados”.
3. Convertir el onboarding en una secuencia de 2–3 pasos con progreso visible y una sola acción principal.
4. Reducir el dashboard inicial a tareas prioritarias; mover analítica y actividad secundaria a una sección posterior.
5. Añadir un patrón común de error summary + `aria-describedby` en formularios complejos.
6. Alinear el autocompletado de programas con el autocompletado institucional.
7. Completar la prueba en navegador con 375 px, 768 px, 1024 px, 1440 px, zoom 200%, dark mode, reduced motion y teclado.

## Estado de implementación OpenSpec

Completadas: 14 de 16 tareas.

Pendientes:

- `3.1`: consolidación completa de breakpoints históricos.
- `4.3`: matriz visual/runtime en todos los viewport, temas, zoom y reduced motion; bloqueada por el entorno local.


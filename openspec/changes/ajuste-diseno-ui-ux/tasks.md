# Tasks

## 1. Fundamentos visuales y foco

- [x] 1.1 Definir tokens semánticos Tailwind CSS 4 para contenido, superficies, bordes, primary, danger, success, warning y focus, con mapeos claro/oscuro; verificar que los tokens se generan y que no se modifican APIs ni datos.
- [x] 1.2 Añadir la capa base `focus-visible` para controles nativos y revisar todos los `outline: none` existentes; verificar con navegación Tab/Shift+Tab y una prueba de interfaz que cada control tenga indicador visible.
- [x] 1.3 Reemplazar los colores funcionales que fallan contraste por tokens aprobados; verificar con una prueba automatizada de ratios y una tabla de pares claro/oscuro documentada en el cambio.
- [x] 1.4 Documentar la escala tipográfica y de controles en `docs/` y aplicar mínimos de cuerpo, labels, inputs y botones; verificar que los formularios principales mantengan controles de al menos 44 px y cuerpo legible en móvil.

## 2. Componentes y estados accesibles

- [x] 2.1 Normalizar variantes de botones, estados disabled/loading/pressed y feedback de error/éxito en componentes compartidos; verificar con tests de interfaz que el estado visual y el atributo semántico coincidan.
- [x] 2.2 Mejorar el autocompletado institucional con ArrowUp/ArrowDown, Enter, Escape, opción activa y `aria-activedescendant`; verificar el flujo completo solo con teclado y con lector de árbol accesible cuando esté disponible.
- [x] 2.3 Revisar dialogs, disclosures, navegación expandible, tablas y overlays para asegurar nombre, estado, foco inicial, ruta de escape y foco no obstruido; verificar con casos de teclado y focus-visible.
- [x] 2.4 Sustituir emojis y símbolos estructurales usados como iconos por SVG de la familia existente y marcar los decorativos como `aria-hidden`; verificar que los controles con icono tengan nombre accesible.

## 3. Responsive, tipografía y densidad

- [x] 3.1 Consolidar breakpoints y contenedores en una estrategia mobile-first con `sm`, `md`, `lg` y `xl`; verificar ausencia de overflow horizontal en 375 px, tablet, landscape y escritorio.
- [x] 3.2 Reestructurar tablas densas para móvil mediante tarjetas o disclosure sin perder columnas esenciales; verificar lectura, orden de foco y disponibilidad de acciones en viewport estrecho.
- [x] 3.3 Ajustar jerarquía del dashboard para una CTA primaria por sección y convertir acciones secundarias en variantes subordinadas; verificar visualmente que el color no sea el único diferenciador.
- [x] 3.4 Añadir variantes de reduced motion a flip card, tooltips, spinners, hover y transiciones; verificar que la interfaz conserve feedback y no dependa de eventos de fin de animación.
- [x] 3.5 Eliminar los enlaces duplicados de instituciones del header móvil y dejar el drawer como fuente única de navegación secundaria; verificar que el header no se solape en 375 px y 768 px.
- [x] 3.6 Convertir la tabla de instituciones asociadas en tarjetas o disclosure en móvil, preservando selección, contexto activo, identidad, ubicación, SNIES y acciones; verificar ausencia de overflow horizontal y foco operable.
- [x] 3.7 Sustituir el breadcrumb completo en móvil por retorno/contexto compacto, manteniendo el título actual y una ruta de escape accesible; verificar rutas de dashboard, configuración, institución y catálogo.
- [x] 3.8 Reemplazar glyphs Unicode del sidebar por Heroicons semánticos, aumentar la presencia del logo RATIO, ubicar el control de colapso en su encabezado y añadir tooltips a destinos icon-only; verificar consistencia visual, `aria-label` y foco.

## 4. Regla de proceso OpenSpec y pruebas

- [x] 4.1 Añadir a `openspec/config.yaml` o a la documentación de contribución una regla operativa que exija ejecutar `ui-ux-pro-max` en propuesta, aplicación y verificación de todo cambio que toque UI/UX; verificar que la regla sea visible en el contexto de OpenSpec.
- [x] 4.2 Crear o ampliar pruebas de interfaz para foco, contraste, labels, estados, autocompletado, responsive y reduced motion; verificar que los tests fallen ante regresiones representativas.
- [ ] 4.3 Ejecutar la matriz de validación en 375 px, 768 px, 1024 px y 1440 px, con teclado, zoom 200%, light/dark y reduced motion; registrar resultados y excepciones en la documentación del cambio.
- [x] 4.4 Ejecutar `openspec validate "ajuste-diseno-ui-ux" --type change --strict` y el conjunto de pruebas relevante; verificar que la especificación, los artefactos y los criterios UI/UX estén completos antes de archivar.
- [x] 4.5 Ampliar las pruebas de interfaz para header móvil sin duplicados, tarjetas de instituciones, breadcrumb compacto y tooltips del sidebar; verificar regresiones representativas.

## Workflow follow-up

- Aplicar las tareas en una nueva solicitud explícita usando el flujo `openspec apply`.
- Ejecutar `ui-ux-pro-max` antes de cada fase de aplicación y verificación.
- Verificar el cambio y archivarlo solo después de que las pruebas y la matriz responsive estén completas.

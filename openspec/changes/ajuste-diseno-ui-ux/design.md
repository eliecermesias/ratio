# Design

## Context

La aplicación es un MVP web Next.js 15/React 19 que importa Tailwind CSS 4, pero concentra la mayoría de sus estilos en `src/app/globals.css`. La auditoría existente documenta colores inline repetidos, tipografía de 8–12 px, foco inconsistente, múltiples breakpoints, tablas densas y estados de autocompletado que necesitan una revisión de teclado.

## Goals / Non-Goals

**Goals:**

- Crear una capa visual semántica y reutilizable sin cambiar contratos de negocio.
- Corregir primero los riesgos P0 de foco y contraste.
- Reducir divergencias entre landing, auth, dashboard, catálogo y configuración.
- Hacer verificable la calidad UI/UX desde tareas OpenSpec y pruebas de interfaz.

**Non-Goals:**

- Reescribir toda la aplicación en Tailwind utilities en un solo paso.
- Cambiar navegación funcional, permisos, persistencia, APIs o modelo de datos.
- Introducir una librería de componentes externa.
- Resolver una auditoría visual de runtime mientras el entorno no permita navegador local.

## Decisions

### 1. Tokens semánticos CSS-first en Tailwind v4

Se añadirán tokens `@theme` para contenido, superficies, borde, primary, danger, success, warning y focus. Los temas claro/oscuro mapearán variables semánticas en un único punto. Los componentes consumirán tokens (`text-content`, `bg-surface`, `border-border`, `outline-focus`) en vez de hex inline.

**Alternativa descartada:** mantener variables como `--navy`/`--blue` y seguir agregando excepciones por pantalla; conserva la fragmentación que originó los problemas de contraste.

### 2. Capa base de foco `focus-visible`

Se aplicará una regla base para elementos nativos interactivos y se conservarán estilos específicos solo cuando aporten un estado adicional. Se eliminarán `outline: none` que no tengan reemplazo equivalente y se revisarán overlays para que no oculten el foco.

**Alternativa descartada:** usar solamente sombras de borde en inputs; no cubre enlaces, botones, `summary`, navegación ni controles de diálogos.

### 3. Escala tipográfica y controles compartidos

Se definirá una escala mínima de cuerpo, label y caption. Los inputs y botones tendrán una altura táctil común de 44–48 px, con labels persistentes y estados disabled/loading/invalid consistentes. Los captions de 9–11 px solo se conservarán cuando sean información no esencial.

**Alternativa descartada:** subir todos los tamaños globalmente sin clasificar; podría romper densidad de tablas y jerarquía. Se hará por roles semánticos y superficies.

### 4. Responsive por capas estables

Se priorizarán los breakpoints Tailwind `sm`, `md`, `lg` y `xl`, con contenedores y grids mobile-first. Las tablas densas ofrecerán una representación de tarjeta o disclosure en móvil. Los casos que realmente necesiten un breakpoint intermedio deberán documentar el motivo.

**Alternativa descartada:** conservar los 13 breakpoints actuales y ajustar cada selector de forma aislada; aumenta regresiones en tablet y landscape.

### 5. Semántica nativa antes que widgets custom

Autocomplete, dialog, navegación expandible y formularios conservarán elementos nativos siempre que sea posible. Cuando se usen roles ARIA, se implementará el patrón completo: estado, foco, teclado, relación entre control y popup y ruta de escape.

**Alternativa descartada:** resolver accesibilidad solo agregando `aria-label`; un nombre no sustituye interacción de teclado ni gestión de foco.

### 6. Política de revisión UI/UX para OpenSpec

La configuración y documentación de contribución OpenSpec incluirán una regla operativa: todo cambio que toque UI/UX debe ejecutar `ui-ux-pro-max` en las fases de propuesta, aplicación y verificación, registrar los criterios aplicables y conservar evidencia de checks. Los cambios puramente backend no tendrán que inventar requisitos visuales, pero la regla de proceso quedará visible para el agente y revisores.

### 7. Validación progresiva

Se combinarán pruebas estáticas de tokens/selectores y tests de interfaz con una matriz manual o automatizada en 375 px, 768 px, 1024 px y 1440 px; teclado completo; zoom 200%; light/dark; y reduced motion. La validación se ejecutará por lotes para evitar una reescritura riesgosa del CSS.

### 8. Navegación móvil sin duplicación

El drawer será la única fuente de navegación de destinos secundarios en móvil. Se eliminarán los enlaces específicos de instituciones del header móvil para evitar solapamiento y competencia visual. El breadcrumb completo se sustituirá por un contexto compacto de regreso y título, conservando una ruta de escape clara.

### 9. Instituciones como tarjetas en viewport estrecho

La tabla de asociaciones mantendrá su representación tabular en escritorio y cambiará a tarjetas en móvil. Cada tarjeta conservará selección de institución activa, nombre, ciudad, sede, SNIES y acciones. Se evitará usar `min-width` de escritorio en móvil y se aplicará `overflow-wrap: anywhere` solo a identificadores o nombres largos.

### 10. Sidebar colapsado y sistema de iconos

El sidebar expandido mostrará el logo RATIO en un encabezado propio y un control de colapso iconográfico alineado a la derecha. El rail colapsado conservará el logo como ancla y usará Heroicons outline semánticos con tamaño y stroke consistentes. Los labels se ocultarán visualmente solo en el rail; cada destino tendrá tooltip en hover/focus y nombre accesible.

**Alternativa descartada:** mantener glyphs Unicode y truncar labels con ellipsis; genera inconsistencia visual y oculta contexto esencial.

## Risks / Trade-offs

- [Riesgo] Cambiar colores semánticos puede alterar branding percibido → [Mitigación] conservar la paleta azul/navy existente y ajustar únicamente tonos que fallan contraste.
- [Riesgo] Subir tipografía aumenta la altura de tarjetas y tablas → [Mitigación] reducir redundancia y aplicar disclosure/card layout en zonas densas.
- [Riesgo] Los selectores globales pueden afectar páginas antiguas → [Mitigación] introducir tokens y foco por capas, ejecutar tests de interfaz y revisar rutas representativas.
- [Riesgo] El entorno local siga sin navegador → [Mitigación] separar checks estáticos de evidencia visual y dejar los casos runtime explícitamente pendientes.
- [Riesgo] La regla de skill no sea aplicada por herramientas externas → [Mitigación] documentarla en config/context, tasks y checklist de verificación; cualquier agente debe reportar si no pudo ejecutar la skill.


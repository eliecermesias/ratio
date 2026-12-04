# Auditoría UI/UX enfocada: tipografía, sidebar y móvil

Fecha: 2026-12-03  
Skill aplicada: `ui-ux-pro-max`  
Alcance: revisión estática del dashboard y sus estilos; no sustituye una prueba visual en navegador.

## Resumen

Los tres problemas reportados son válidos y están relacionados: la interfaz fue construida con una base desktop y varios estilos locales muy compactos, mientras que en móvil el sidebar simplemente desaparece. La experiencia resulta utilizable en escritorio, pero pierde legibilidad y navegación al reducir el viewport.

## Hallazgos

### 1. Tipografía demasiado pequeña — severidad alta

- El `body` ya tiene una base de `16px`, pero numerosos componentes la sobreescriben con `8px`, `9px`, `10px`, `11px` y `12px`.
- En la hoja actual hay aproximadamente 6 declaraciones de `8px`, 17 de `9px`, 42 de `10px`, 55 de `11px` y 45 de `12px`.
- La navegación lateral usa `12px`, sus submenús `10px` y estados auxiliares llegan a `9px`.
- Varias descripciones, metadatos, etiquetas y acciones son información necesaria, no texto puramente decorativo; por tanto no deberían tratarse como captions.

Esto contradice la guía de `ui-ux-pro-max`: cuerpo mínimo de `16px` en móvil, escala tipográfica consistente y evitar texto corporal menor de `12px`. El problema no se resuelve únicamente aumentando el `body`; hay que corregir los overrides por componente.

### 2. Sidebar sin opción de ocultar/contraer — severidad alta

- El componente de navegación permite expandir submenús individuales mediante `aria-expanded`, pero no existe un estado para contraer el sidebar completo.
- El layout reserva una columna fija de `232px` en escritorio y de `200px` hasta `1100px`.
- No existe un control visible con nombre como “Contraer menú” o “Abrir menú”, ni un `aria-controls` para comunicar ese estado.

La consecuencia es una navegación poco adaptable: ocupa espacio en escritorio y no ofrece una alternativa equivalente cuando el ancho disminuye.

### 3. Comportamiento móvil incompleto — severidad crítica

- En `max-width: 820px`, `.dashboard-sidebar { display: none; }`.
- El header muestra marca y algunos enlaces directos, pero no muestra un botón de menú ni un drawer/off-canvas.
- En consecuencia, las rutas globales del sidebar dejan de estar disponibles desde móvil.
- La hoja contiene muchos breakpoints heredados (`520`, `560`, `600`, `620`, `640`, `680`, `800`, `820`, `850`, `1040`, `1065`, `1100`, `1200`), lo que dificulta razonar el comportamiento como sistema móvil-first.
- Existen zonas densas y tablas con anchos mínimos que requieren comprobarse en 375 px y 768 px para evitar scroll horizontal o controles demasiado pequeños.

## Recomendación de diseño

### Tipografía

Adoptar una escala semántica y eliminar tamaños arbitrarios:

| Rol | Tamaño recomendado | Uso |
| --- | ---: | --- |
| Cuerpo | `16px` | Párrafos, tablas, contenido principal |
| Navegación | `14px` | Elementos del sidebar y topbar |
| Label | `14px` | Formularios y filtros |
| Caption | `12px` | Metadatos secundarios, nunca acciones esenciales |
| H3 | `18px` | Títulos de panel |
| H2 | `24px` | Secciones |
| H1 | `32px` | Título de página |

Usar `line-height: 1.5` como mínimo para cuerpo y conservar contraste AA de al menos `4.5:1`.

### Sidebar

- Escritorio: sidebar expandido de aproximadamente `256px`.
- Estado contraído: rail de `72px`, mostrando iconos y tooltips accesibles.
- Botón de 44–48 px con `aria-expanded`, `aria-controls` y etiqueta visible para lector de pantalla.
- Guardar la preferencia solo si no rompe la navegación y respetar el ancho disponible.

### Móvil

- Por debajo de `1024px`, sidebar cerrado por defecto.
- Botón “Abrir menú” en el header, con drawer lateral, overlay y botón “Cerrar menú”.
- Cerrar con `Escape`, clic en overlay y navegación por teclado; devolver el foco al botón que abrió el drawer.
- Bloquear el scroll del documento mientras el drawer está abierto.
- Mantener destinos globales dentro del drawer, no solo enlaces especiales de instituciones.
- Validar 375 px, 768 px, 1024 px y 1440 px, además de zoom al 200% y reduced motion.

## Intuitividad estimada

Evaluación heurística, no prueba con usuarios:

| Área | Actual | Después de corregir |
| --- | ---: | ---: |
| Legibilidad | 5/10 | 8/10 |
| Navegación escritorio | 7/10 | 8/10 |
| Navegación móvil | 3/10 | 8/10 |
| Adaptación responsive | 4/10 | 8/10 |
| **Promedio** | **4.75/10** | **8/10** |

La mayor fricción actual es móvil: el usuario no puede descubrir ni abrir las opciones que desaparecieron. La solución del drawer, junto con una tipografía de 16/14 px y targets táctiles de 44–48 px, debería hacer la experiencia mucho más predecible.

## Siguiente cambio OpenSpec sugerido

Crear o actualizar un cambio que cubra explícitamente:

1. Escala tipográfica semántica y migración de overrides menores de `12px`.
2. Sidebar expandido/contraído en escritorio.
3. Drawer móvil con estados accesibles, foco y Escape.
4. Breakpoints sistemáticos mobile-first y prueba de overflow.
5. Auditoría visual final en 375/768/1024/1440 px.


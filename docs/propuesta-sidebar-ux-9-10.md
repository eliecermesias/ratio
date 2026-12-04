# Propuesta de evolución del sidebar hacia 9/10

Fecha: 2026-12-03  
Base: revisión `ui-ux-pro-max` posterior a la implementación del drawer móvil.

## Problemas actuales

1. El texto “Contraer menú” se percibe pesado y compite visualmente con la marca.
2. El control está dentro del flujo vertical del sidebar y consume una fila adicional.
3. “Módulos” y “Configuración” no funcionan como grupos mutuamente excluyentes.
4. Al abrir Configuración, el menú crece y aparece un scroll interno visible.
5. El estado de expansión vive en cada elemento, por lo que la navegación no coordina su densidad.

## Diseño propuesto

### Control de contraer

- Ubicación: esquina superior derecha del encabezado del sidebar, alineado horizontalmente con el logo.
- Estado expandido: solo icono de chevron con tooltip “Contraer barra lateral”.
- Estado contraído: mismo icono invertido con tooltip “Expandir barra lateral”.
- El nombre accesible permanece en `aria-label`; no es necesario mostrar el texto en línea.
- Mantener un target táctil de 44–48 px y un foco visible.
- En móvil no mostrar este control: usar “Cerrar menú” dentro del drawer y el botón “Abrir menú” en el header.

### Agrupación de navegación

```text
Logo                         [chevron]

Inicio

Módulos                 [⌄]
  CurricIA
  SyllabIA
  PlaneaIA
  GeneraIA
  EvalIA
  ImpactIA
  GovernIA
  VitaeIA

Configuración           [⌄]
  Perfil
  Instituciones
  Preferencias
  ...

Usuario
```

- “Módulos” debe convertirse en un grupo raíz con los módulos actuales como hijos.
- “Configuración” debe ser el segundo grupo raíz con sus opciones actuales.
- Solo un grupo raíz puede estar abierto a la vez.
- Al abrir “Módulos”, “Configuración” se cierra; al abrir “Configuración”, “Módulos” se cierra.
- La ruta activa determina el grupo inicial abierto.
- Si el usuario navega dentro de un grupo, ese grupo permanece abierto.
- Si la barra está contraída, solo se muestran iconos; el tooltip debe incluir el nombre completo.

## Scroll y densidad

- Evitar un scrollbar visible como parte de la composición.
- El área de navegación puede seguir siendo desplazable si el viewport es muy bajo, pero con `scrollbar-width: none` y un indicador de continuidad sutil cuando haya más contenido.
- Mantener fijo el encabezado/logo y el bloque de usuario.
- Con un único grupo abierto, la navegación habitual debe caber sin scroll en una altura de escritorio estándar.
- No usar `overflow: hidden` si ello impide alcanzar opciones con teclado o zoom 200%.

## Accesibilidad e interacción

- El botón de cada grupo debe exponer `aria-expanded` y `aria-controls`.
- El contenido del grupo debe tener un `id` estable y un nombre accesible.
- ArrowUp/ArrowDown deben recorrer los elementos visibles sin crear un orden de foco inesperado.
- Escape puede cerrar el drawer móvil; en escritorio no debe borrar el contexto activo.
- El grupo activo debe diferenciarse por texto, icono y fondo/borde, no solo por color.
- No depender de hover para descubrir opciones.

## Ruta para subir de 7.4/10 a 9/10

### P0 — Navegación y legibilidad

- Implementar los dos grupos raíz como acordeón exclusivo.
- Mover el control de contraer al encabezado y dejarlo como icono con tooltip.
- Eliminar el scroll visible del caso normal y validar la altura de navegación.
- Revisar los tamaños restantes de 9–11 px en acciones, estados y datos esenciales.

### P1 — Calidad perceptual

- Definir una escala de espaciado 4/8 px y aplicarla al sidebar y cards.
- Unificar estados hover, active, pressed y focus con transiciones breves.
- Mejorar el estado activo con una barra lateral o borde de 3 px además del fondo.
- Añadir tooltips accesibles al rail contraído.
- Revisar truncamiento de nombres largos y permitir wrapping controlado.

### P1 — Responsive y accesibilidad

- Validar 375, 768, 1024 y 1440 px, landscape y zoom 200%.
- Comprobar teclado completo, Escape, foco visible, foco devuelto y lector de pantalla.
- Revisar dark mode y contraste de iconos, bordes, tooltip y estado activo.
- Comprobar que no exista overflow horizontal ni scroll-jacking.

### P2 — Confianza y facilidad de uso

- Añadir estados de carga, error y recuperación a acciones del dashboard.
- Hacer que cada tarjeta/CTA comunique claramente qué ocurrirá al activarla.
- Incorporar breadcrumbs consistentes en las pantallas profundas.
- Realizar una prueba breve con 3–5 usuarios o una evaluación de tareas: abrir módulo, entrar a Configuración, localizar Instituciones y volver al dashboard.

## Criterio para declarar 9/10

No se debe asignar 9/10 solo porque el CSS “se vea bien”. Se requiere que la navegación sea predecible con mouse, teclado y móvil; que el grupo activo sea evidente; que el sidebar no introduzca scroll visual en el caso normal; y que la matriz responsive, contraste, zoom y reduced motion tenga evidencia registrada.


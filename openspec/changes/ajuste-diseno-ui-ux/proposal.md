# Proposal

## Why

La auditoría UI/UX de RATIO identificó riesgos P0–P2 en foco de teclado, contraste, legibilidad, jerarquía visual, responsive y estados de formularios. Es necesario corregirlos antes de seguir ampliando el dashboard y las pantallas de configuración para que la interfaz sea consistente, operable por teclado y usable en móvil, dark mode y zoom.

Además, los trabajos de OpenSpec que modifiquen interfaz deben aplicar de forma sistemática el conocimiento de `ui-ux-pro-max`; de lo contrario, cada cambio puede volver a introducir inconsistencias de accesibilidad o diseño.

## What Changes

- Crear un sistema visual basado en tokens semánticos Tailwind CSS 4 para contenido, superficies, bordes, estados y foco, con equivalentes claro/oscuro.
- Restaurar un indicador `focus-visible` consistente en enlaces, botones, formularios, navegación, autocompletados y overlays.
- Ajustar colores secundarios y estados para cumplir contraste WCAG AA, evitando que el color sea el único indicador.
- Normalizar tipografía, tamaños de controles, espaciado, botones y jerarquía de acciones del dashboard, autenticación, catálogo y configuración.
- Simplificar breakpoints y reforzar el comportamiento responsive en 375 px, tablet, landscape y escritorio.
- Mejorar navegación de teclado y semántica del autocompletado institucional, tablas, modales, errores y estados de carga.
- Sustituir emojis o símbolos estructurales por iconos SVG consistentes y mantener alternativas accesibles.
- Evitar navegación duplicada en el header móvil y delegar las rutas de instituciones al drawer accesible.
- Convertir la tabla de instituciones asociadas en tarjetas móviles sin overflow horizontal.
- Reemplazar breadcrumbs densos en móvil por un contexto compacto de retorno y título actual.
- Refinar el sidebar colapsado con Heroicons semánticos, logo RATIO visible, tooltips y control de expansión ubicado en el encabezado.
- Añadir verificación de UI/UX y accesibilidad a las tareas y criterios de validación de cambios OpenSpec que afecten interfaz.

## Capabilities

### New Capabilities

- `ui-accessibility`: comportamiento transversal de accesibilidad, foco visible, contraste, navegación de teclado, feedback de formularios y soporte responsive de la interfaz web.

### Modified Capabilities

- Ninguna. Las capacidades existentes de navegación de configuración y gestión institucional no cambian sus reglas de negocio; solo consumirán los patrones visuales y de accesibilidad transversales.

## Impact

- `src/app/globals.css` y la configuración de tokens Tailwind CSS 4.
- Componentes compartidos de navegación, botones, formularios, autenticación, dashboard, catálogo institucional, tablas y diálogos.
- Pruebas de interfaz y validaciones de accesibilidad/responsive.
- `openspec/config.yaml` y/o documentación de contribución OpenSpec para establecer que toda acción que afecte UI/UX debe ejecutar `ui-ux-pro-max` antes de planificar, aplicar y verificar.
- No se prevén cambios de API, base de datos ni contratos de negocio.

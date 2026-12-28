---
name: calendarios
description: "Diseña e implementa calendarios responsive personalizables con eventos etiquetados, localización en español y modal extensible para crear o editar elementos."
---

# Calendarios

Usa esta habilidad cuando una funcionalidad necesite mostrar fechas, sesiones, reservas, actividades, hitos o cualquier otro elemento temporal en un calendario.

## Resultado esperado

Construye una experiencia de calendario inspirada en el patrón de Mobiscroll Event Calendar con `locale="es"`:

- vista mensual como punto de partida, responsive para móvil y escritorio;
- eventos visibles como etiquetas dentro de las celdas, con popover cuando no haya espacio;
- navegación por mes y selección clara del día activo;
- colores semánticos y leyenda o texto complementario, sin depender solo del color;
- acción visible `Agregar evento` y creación desde una fecha o franja seleccionada;
- al agregar o editar un evento, abrir una modal con formulario base extensible y botones `Cancelar` y `Guardar`;
- posibilidad de adicionar, ocultar, eliminar y reordenar campos de la modal según el dominio;
- localización de nombres de meses, días, controles y fechas en español;
- estados de carga, vacío, error y guardado exitoso.

La referencia visual y de interacción es [Mobiscroll Event Labels](./references/mobiscroll-pattern.md). No copies código propietario ni asumas que Mobiscroll está instalado.

## Decisiones de implementación

1. Revisa primero si el proyecto tiene Mobiscroll y una licencia habilitada. Si no existe, reproduce el comportamiento con React, CSS del sistema existente y controles HTML accesibles; no agregues una dependencia comercial silenciosamente.
2. Separa el componente visual del calendario, la modal de evento y las operaciones de persistencia. El calendario recibe eventos y callbacks; la modal valida y devuelve un borrador.
3. Mantén el evento en una forma explícita:

```ts
type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end?: string;
  allDay?: boolean;
  description?: string;
  category?: string;
  color?: string;
  location?: string;
  metadata?: Record<string, unknown>;
};
```

4. La modal debe incluir, según el dominio, campos base como título, fecha, hora de inicio, hora de fin, todo el día, descripción, categoría o tipo, ubicación y recursos relacionados. Los campos requeridos deben estar etiquetados y mostrar el error junto al campo.
5. Modela los campos como configuración, no como JSX fijo. Permite `text`, `textarea`, `date`, `time`, `number`, `checkbox`, `select`, `url` y referencias a catálogos. Cada campo debe admitir identificador estable, etiqueta, orden, visibilidad, requerido/opcional, valor inicial, opciones y reglas de validación.
6. Permite que la configuración del dominio agregue nuevos campos, oculte campos opcionales, elimine campos personalizados y cambie su orden. Los campos base del calendario (`title`, `start` y la consistencia temporal) no deben eliminarse; solo pueden cambiar etiqueta o presentación.
7. Guarda los valores adicionales en una estructura tipada como `customFields`, valida sus claves y tipos en servidor y rechaza campos que no estén declarados por la configuración vigente. No uses el cliente como autoridad para inventar permisos o catálogos.
8. Si la aplicación permite que una persona agregue un campo durante la edición, muestra un selector de tipos y una etiqueta visible, ofrece eliminarlo antes de guardar y confirma la pérdida de datos si el campo ya tiene valor.
9. Al guardar, deshabilita el botón mientras se procesa, muestra feedback y actualiza el calendario solo después de una respuesta exitosa. Ante un error, conserva el borrador para que el usuario pueda corregirlo o reintentar.
10. No uses drag-and-drop como única forma de mover eventos. Si se implementa, ofrece también edición desde modal y una alternativa de teclado.
11. En dominios multi-IES, filtra eventos y mutaciones por la institución y el contexto autorizados en servidor. Los identificadores enviados por el cliente no son autorización.

### Contrato de campos personalizables

```ts
type CalendarFieldDefinition = {
  id: string;
  label: string;
  type: "text" | "textarea" | "date" | "time" | "number" | "checkbox" | "select" | "url";
  order: number;
  visible?: boolean;
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  defaultValue?: string | number | boolean;
  helpText?: string;
};

type CalendarEvent = {
  id: string;
  title: string;
  start: string;
  end?: string;
  allDay?: boolean;
  description?: string;
  category?: string;
  color?: string;
  location?: string;
  customFields?: Record<string, string | number | boolean | null>;
};
```

## Accesibilidad y responsive

- Usa encabezados secuenciales, `aria-label` para navegación y botones de icono, foco visible y retorno del foco al elemento que abrió la modal.
- La modal debe cerrarse con `Escape`, tener cierre explícito y confirmar o advertir si hay cambios sin guardar.
- Los controles interactivos deben tener al menos 44px de área táctil y separación suficiente.
- El calendario no debe producir scroll horizontal en móvil. En pantallas pequeñas prioriza una agenda/lista diaria o semanal y conserva acceso a los eventos.
- No comuniques estados únicamente mediante color; usa texto, iconos accesibles o etiquetas.
- Respeta `prefers-reduced-motion` y evita animaciones que desplacen el contenido o oculten el foco.

## Validación

Antes de entregar, verifica:

- crear, editar y cancelar un evento desde la modal;
- adicionar, ocultar, eliminar y reordenar campos según una configuración del dominio;
- impedir que se eliminen los campos estructurales del evento;
- conservar valores y mostrar confirmación al eliminar un campo personalizado con datos;
- validación de fecha y hora, incluyendo fin anterior al inicio;
- evento de todo el día y evento con franja horaria;
- múltiples eventos el mismo día y desbordamiento de etiquetas;
- navegación de teclado y lector de pantalla;
- comportamiento móvil, estados de carga/error/vacío y reintento;
- aislamiento del contexto y auditoría cuando el calendario persiste datos.

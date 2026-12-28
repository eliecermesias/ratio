# Patrón de referencia: Mobiscroll Event Labels

Fuente: <https://demo.mobiscroll.com/react/eventcalendar/event-labels#locale=es>

La referencia presenta un calendario React responsive con vista mensual de escritorio y móvil. Los eventos se muestran como etiquetas dentro de las celdas; cuando no caben, se agrupan en un popover. La demostración permite seleccionar idioma y contempla creación, edición, drag-and-drop, eventos recurrentes, recursos y vistas de calendario, scheduler, timeline y agenda.

Para RATIO se adopta únicamente el patrón visual y de interacción:

- calendario mensual con etiquetas de eventos;
- popover o agenda auxiliar para días con muchos eventos;
- navegación y controles localizados en español;
- modal separada para crear o editar el elemento;
- formulario de evento extensible: además de los datos base, cada dominio puede aportar campos propios y decidir cuáles se muestran;
- adaptación de vista para móvil y escritorio.

La personalización recomendada no modifica el calendario visual. Se configura el formulario mediante un esquema de campos:

```ts
const fields = [
  { id: "resource", label: "Recurso", type: "select", order: 20, required: true },
  { id: "notes", label: "Notas", type: "textarea", order: 30, visible: true },
];
```

Los campos estructurales (`title`, `start` y la coherencia entre inicio y fin) siempre permanecen. Los campos propios del dominio se almacenan bajo `customFields`, se validan en servidor y pueden agregarse, ocultarse, eliminarse o reordenarse desde la configuración autorizada. Si se permite añadir campos durante la edición, debe existir una confirmación antes de eliminar un campo que ya tenga valor.

No se debe copiar código, estilos propietarios ni asumir que la dependencia comercial está disponible. Si el proyecto no tiene una licencia y dependencia configuradas, implementar el patrón con los componentes y tokens visuales existentes.

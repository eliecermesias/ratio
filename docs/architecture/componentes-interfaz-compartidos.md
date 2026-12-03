# Componentes de interfaz compartidos

Este documento registra las convenciones de los controles compartidos creados al implementar Gestión de IES y sirve de referencia para nuevos módulos. Los componentes están en `src/components`; mantienen presentación e interacción genérica, mientras cada módulo conserva sus datos, textos de negocio, permisos y operaciones.

## Componentes disponibles

### `CheckControl` y `RadioControl`

Se importan desde `@/components/selection-controls`.

```tsx
import { CheckControl, RadioControl } from "@/components/selection-controls";

<CheckControl
  label="Seleccionar programa"
  checked={selected}
  onChange={setSelected}
  caption="Seleccionar todos" // opcional
/>

<RadioControl
  label="Usar como contexto"
  name="academicContext"
  value={institutionId}
  checked={active}
  onChange={setActiveContext}
/>
```

Ambos controles conservan inputs HTML nativos con etiquetas accesibles y estado controlado. El icono Heroicon solo representa visualmente el estado; el nombre accesible proviene de `label`. El foco de teclado debe permanecer visible. No añadir lógica de selección del dominio dentro de estos componentes.

### `ActionMenu`

Se importa desde `@/components/action-menu`. Recibe la etiqueta del registro y una lista de acciones con texto, icono y callback. `variant` acepta `default`, `warning` o `danger`; `dividerBefore` separa grupos de opciones. El texto del botón es configurable mediante `triggerText` y por defecto es `Acciones`.

```tsx
import { ArchiveBoxIcon, EyeIcon, TrashIcon } from "@heroicons/react/24/outline";
import { ActionMenu } from "@/components/action-menu";

<ActionMenu
  label={record.name}
  triggerText="Acciones"
  actions={[
    { label: "Ver", icon: <EyeIcon aria-hidden="true" />, onSelect: openRecord },
    { label: "Archivar", icon: <ArchiveBoxIcon aria-hidden="true" />, onSelect: archiveRecord, variant: "warning", dividerBefore: true },
    { label: "Eliminar", icon: <TrashIcon aria-hidden="true" />, onSelect: deleteRecord, variant: "danger" },
  ]}
/>
```

El componente cierra el menú antes de invocar `onSelect`. El panel flota sobre el contenido inferior sin aumentar la altura de una fila. Los iconos de acciones deben ser decorativos (`aria-hidden`) y acompañar texto visible; no usar iconos solos como nombre de acciones.

## Convenciones visuales

- Usar Heroicons Outline de 24 px como fuente de iconografía para acciones y controles.
- Usar Source Sans 3 para encabezados y texto de la experiencia de Instituciones; reservar tamaños menores para metadatos, no para el texto de acciones principales.
- Mantener una paleta azul y neutra en estos controles, estados seleccionados claramente distinguibles, foco de teclado visible y objetivos de clic de al menos 24 px.
- Distinguir operaciones destructivas mediante color y separación visual; la confirmación del impacto corresponde al módulo, con SweetAlert2 cuando la acción cambia o elimina datos.
- Mantener el texto específico, autorización, confirmación y callbacks del lado del módulo. No incluir reglas de negocio en un control compartido.
- Antes de crear un nuevo control equivalente, buscar y extender estos componentes mediante props si la variación sigue siendo genérica. Si el patrón implica una interacción nueva, documentar su contrato y añadir escenarios OpenSpec observables.

## Aplicación en Gestión de IES

`/configuracion/instituciones` compone estos controles en la tabla del catálogo personal, el selector del contexto activo, la lista colapsable de vínculos inactivos y la modal de programas. El menú de acciones contextualiza sus operaciones: consulta y selección de programas, desactivación y eliminación. Sus nombres y callbacks se mantienen en la pantalla de Instituciones.

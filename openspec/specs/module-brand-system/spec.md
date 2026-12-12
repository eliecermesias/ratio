# module-brand-system Specification

## Purpose

Definir una identidad visual modular consistente, accesible y reutilizable para que los logos de RATIO conserven su integridad y se adapten correctamente a navegación, dashboards, documentos y futuras superficies.

## Requirements

### Requirement: Registro de identidad por módulo
El sistema MUST mantener para cada módulo vigente un registro de identidad con logo principal, isotipo compacto, color de marca, texto alternativo, procedencia y estado de validación. Los recursos publicados MUST corresponder al mismo módulo definido en el catálogo canónico.

#### Scenario: Recurso de identidad completo
- **WHEN** una superficie solicita la identidad de un módulo vigente
- **THEN** el sistema entrega recursos validados y los metadatos de marca correspondientes a ese módulo

#### Scenario: Recurso ausente o inválido
- **WHEN** el recurso solicitado no existe o no supera la validación
- **THEN** el sistema usa una representación de respaldo identificable sin mostrar una imagen rota ni confundirla con otro módulo

### Requirement: Validación de recursos gráficos
Todo recurso de marca MUST validarse antes de publicarse en la interfaz. La validación MUST comprobar formato admitido, transparencia cuando aplique, legibilidad, asociación con el módulo correcto, ausencia de corrupción y encuadre visual utilizable.

#### Scenario: Logo transparente válido
- **WHEN** un logo PNG RGBA íntegro tiene transparencia y contenido visual identificable
- **THEN** el sistema lo registra como candidato válido y conserva sus dimensiones originales como metadato

#### Scenario: Dimensiones de origen diferentes
- **WHEN** varios logos válidos tienen lienzos o proporciones diferentes
- **THEN** el sistema normaliza su caja de presentación y alineación óptica sin deformar, recortar ni estirar el contenido

#### Scenario: Archivo gráfico inválido
- **WHEN** un recurso está corrupto, vacío o asociado al módulo equivocado
- **THEN** el sistema impide su publicación y reporta el motivo de la validación fallida

### Requirement: Integridad de la familia visual RATIO
Las variantes de módulo MUST conservar la geometría base de la R de RATIO y MUST diferenciarse mediante color, elemento distintivo y denominación. El sistema MUST evitar alteraciones de proporción, recoloreados arbitrarios o composiciones que cambien el significado del logo aprobado.

#### Scenario: Generación de una variante compacta
- **WHEN** se deriva un isotipo desde un logo aprobado
- **THEN** la variante conserva la geometría y el distintivo del módulo, omite el nombre incorporado en la imagen y mantiene fondo transparente

#### Scenario: Renderizado responsivo
- **WHEN** un logo cambia de tamaño para ajustarse a una superficie
- **THEN** conserva su proporción, nitidez y área de seguridad sin deformación

### Requirement: Variantes de marca documentadas
La identidad de cada módulo MUST documentar su logo completo, isotipo, versiones sobre fondo claro y oscuro, uso monocromático y área de seguridad. El registro MUST indicar cuáles variantes existen y cuáles están pendientes, sin sustituirlas por versiones no aprobadas.

#### Scenario: Consulta de lineamientos de marca
- **WHEN** una persona responsable consulta la guía de identidad modular
- **THEN** encuentra la paleta, tipografía, iconografía, espaciado, usos permitidos y variantes disponibles de cada módulo

#### Scenario: Variante todavía no disponible
- **WHEN** una superficie requiere una variante que permanece pendiente
- **THEN** el sistema selecciona una variante aprobada compatible o una representación de respaldo y no fabrica una versión visual no documentada

### Requirement: Isotipos compactos en el menú lateral
El menú lateral MUST usar el isotipo compacto sin nombre incrustado en la imagen para cada módulo. El enlace MUST conservar su etiqueta textual accesible y un estado activo distinguible, incluso cuando el menú se presente colapsado.

#### Scenario: Menú lateral expandido
- **WHEN** el menú lateral muestra icono y etiqueta del módulo
- **THEN** usa el isotipo compacto junto al nombre como texto real y no duplica el nombre dentro de la imagen

#### Scenario: Menú lateral colapsado
- **WHEN** el menú lateral oculta las etiquetas visuales
- **THEN** cada enlace mantiene nombre accesible, foco visible e identificación inequívoca mediante su isotipo

#### Scenario: Altura disponible limitada
- **WHEN** los ocho módulos no caben en la altura disponible del menú
- **THEN** el sistema conserva accesibles todos los enlaces mediante un desplazamiento contenido, discreto y operable con puntero y teclado

### Requirement: Logos de mayor jerarquía en dashboards
El dashboard principal y el encabezado de cada dashboard de módulo MUST usar una variante de mayor jerarquía distinta del isotipo compacto del menú. La presentación MUST preservar legibilidad, alineación y espacio de seguridad en todos los tamaños admitidos.

#### Scenario: Tarjeta del dashboard principal
- **WHEN** el sistema representa un módulo en el catálogo visual del dashboard
- **THEN** muestra su logo aprobado de mayor jerarquía y no reutiliza el icono reducido del sidebar como único recurso visual

#### Scenario: Encabezado del dashboard de módulo
- **WHEN** una persona abre el espacio de trabajo de un módulo
- **THEN** el encabezado presenta la identidad completa o una composición equivalente aprobada para esa superficie

### Requirement: Tema visual accesible por módulo
El dashboard y las herramientas de cada módulo MUST aplicar su color de marca mediante variables temáticas consistentes. Texto, títulos, controles, estados activos y mensajes MUST cumplir contraste WCAG AA y no depender únicamente del color para comunicar estado.

#### Scenario: Activación del tema de módulo
- **WHEN** una persona entra al dashboard de un módulo
- **THEN** el sistema aplica su color de marca a encabezado, navegación y acentos sin afectar el contenido de otros módulos

#### Scenario: Contraste insuficiente del color principal
- **WHEN** el color de marca no alcanza el contraste requerido como fondo de texto
- **THEN** el sistema usa una variante tonal aprobada o un color de texto compatible que cumpla WCAG AA

#### Scenario: Estado activo en navegación
- **WHEN** una opción de navegación está activa
- **THEN** el sistema la distingue mediante color y al menos otro indicador visual o semántico

#### Scenario: Franja lateral del estado actual
- **WHEN** una opción activa se presenta en el sidebar
- **THEN** usa el color principal del módulo en una franja lateral interna de 6 px, fondo claro del mismo módulo y ningún borde perimetral

### Requirement: Tratamiento accesible de logos
Los logos informativos MUST exponer un nombre alternativo útil y los logos decorativos junto a una etiqueta equivalente MUST ocultarse de tecnologías de asistencia. Ninguna acción MUST depender de reconocer únicamente una imagen o un color.

#### Scenario: Logo informativo aislado
- **WHEN** un logo identifica el módulo sin una etiqueta textual equivalente cercana
- **THEN** el sistema expone el nombre completo del módulo a tecnologías de asistencia

#### Scenario: Isotipo junto al nombre
- **WHEN** un isotipo aparece dentro de un enlace que ya contiene el nombre del módulo
- **THEN** el sistema trata la imagen como decorativa y conserva un único nombre accesible para el enlace

# Spec Delta

## ADDED Requirements

### Requirement: Navegación lateral de Seguridad
El sistema MUST ofrecer una navegación de Seguridad integrada en el sidebar global, coherente con Configuración y visible para toda persona autenticada.

#### Scenario: Abrir Seguridad
- **WHEN** una persona autenticada selecciona Seguridad en la navegación global
- **THEN** el sistema abre el dashboard de Seguridad y permite expandir el grupo con Usuarios, Perfiles, Responsabilidades, Permisos, Asignaciones y Auditoría

#### Scenario: Opción activa
- **WHEN** la persona navega a una sección de Seguridad
- **THEN** la ruta correspondiente queda resaltada y el breadcrumb identifica la sección actual

### Requirement: Iconografía y estados del sidebar
El menú lateral de Seguridad MUST usar Heroicons consistentes, estados activos, tooltips y comportamiento colapsable equivalente al sidebar de Configuración.

#### Scenario: Sidebar colapsado
- **WHEN** la persona colapsa el sidebar
- **THEN** los iconos permanecen visibles, cada opción conserva un tooltip accesible y el foco de teclado sigue siendo visible

#### Scenario: Menú móvil
- **WHEN** la persona abre Seguridad desde un viewport móvil
- **THEN** el menú se presenta como panel navegable con cierre, backdrop, orden de foco y targets táctiles adecuados

### Requirement: Capacidades en la navegación
La navegación MUST mostrar el estado de disponibilidad de cada sección según las capacidades efectivas sin habilitar acciones rechazadas por el servidor.

#### Scenario: Usuario sin gestión
- **WHEN** una persona no tiene permiso administrativo
- **THEN** puede abrir el dashboard de Seguridad y las secciones de gestión se muestran como solo consulta o no disponibles, según la política definida

#### Scenario: Usuario con gestión institucional
- **WHEN** una persona tiene permisos de gestión en una IES
- **THEN** la navegación habilita únicamente las secciones y acciones compatibles con su institución y alcance

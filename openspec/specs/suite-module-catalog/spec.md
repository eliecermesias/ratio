# suite-module-catalog Specification

## Purpose

Mantener una fuente de verdad funcional para los módulos de RATIO y asegurar que su nombre, propósito, navegación y disponibilidad sean coherentes en todas las superficies de la plataforma.

## Requirements

### Requirement: Catálogo canónico de módulos
El sistema MUST definir como catálogo vigente los módulos CurricIA, SyllabIA, PlaneaIA, GeneraIA, EvalIA, ImpactIA, GovernIA y VitaeIA. Cada módulo MUST tener un identificador estable, nombre, propósito, descripción amigable, ruta, color de marca y recursos visuales asociados.

#### Scenario: Consulta del catálogo vigente
- **WHEN** una superficie de RATIO solicita el catálogo de módulos
- **THEN** el sistema devuelve exactamente los ocho módulos vigentes con sus metadatos completos

#### Scenario: Consistencia de metadatos
- **WHEN** el mismo módulo se presenta en el menú, el dashboard o su espacio de trabajo
- **THEN** el sistema usa el mismo identificador, nombre, ruta, propósito y color de marca

### Requirement: Propósito funcional de los módulos nuevos
El sistema MUST describir GovernIA como gobernanza curricular y gestión de calidad, VitaeIA como gestión de trayectoria académica e ImpactIA como analítica académica y aseguramiento de la calidad.

#### Scenario: Presentación de GovernIA
- **WHEN** una persona consulta la descripción de GovernIA
- **THEN** el sistema comunica su alcance en flujos de aprobación, registro calificado, acreditación, gestión documental, trazabilidad y auditoría

#### Scenario: Presentación de VitaeIA
- **WHEN** una persona consulta la descripción de VitaeIA
- **THEN** el sistema comunica su alcance en hoja de vida docente, perfiles académicos, investigación, producción y evidencias

#### Scenario: Presentación de ImpactIA
- **WHEN** una persona consulta la descripción de ImpactIA
- **THEN** el sistema comunica su alcance en resultados, indicadores, calidad y apoyo a decisiones

### Requirement: Navegación modular coherente
El sistema MUST publicar los módulos vigentes mediante el sidebar global persistente y el dashboard principal. Cada acceso MUST resolver el mismo destino canónico y conservar la institución y el programa académico activos cuando existan.

#### Scenario: Acceso desde el menú lateral
- **WHEN** una persona activa un módulo desde el menú lateral
- **THEN** el sistema abre el dashboard canónico del módulo, conserva el sidebar global y marca su acceso como activo

#### Scenario: Acceso desde el dashboard principal
- **WHEN** una persona activa la tarjeta de un módulo en el dashboard principal
- **THEN** el sistema abre el mismo destino definido para ese módulo en el catálogo

#### Scenario: Conservación del contexto académico
- **WHEN** una persona navega entre módulos con una institución y un programa activos
- **THEN** el nuevo dashboard conserva ese contexto académico hasta que la persona lo cambie

### Requirement: Dashboard de módulo
Cada módulo vigente MUST disponer de un dashboard menor con encabezado, descripción, menú superior persistente e independiente y estado visual propio. Las herramientas que aún no estén implementadas MUST mostrarse como mockup identificable sin simular operaciones completadas.

#### Scenario: Apertura de un dashboard de módulo
- **WHEN** una persona accede a la ruta vigente de un módulo
- **THEN** el sistema muestra su identidad, descripción y menú superior resuelto exclusivamente para ese módulo

#### Scenario: Herramienta no disponible
- **WHEN** una persona encuentra una herramienta presentada como futura o demostrativa
- **THEN** el sistema la identifica claramente como mockup o próxima funcionalidad y no registra una operación real

### Requirement: Descripciones amigables en el dashboard principal
El dashboard principal MUST mostrar una descripción breve y amigable al pasar el puntero o enfocar con teclado la tarjeta de cada módulo. El mensaje MUST tener título legible, contraste suficiente y no depender exclusivamente del puntero.

#### Scenario: Descripción con puntero
- **WHEN** una persona pasa el puntero sobre la tarjeta de un módulo
- **THEN** el sistema muestra un título y un mensaje breve que explican la función del módulo

#### Scenario: Descripción con teclado
- **WHEN** una persona enfoca con teclado la tarjeta de un módulo
- **THEN** el sistema muestra la misma información y permite continuar la navegación sin pérdida de foco

### Requirement: Migración de AnalytIA a ImpactIA
El sistema MUST usar ImpactIA como denominación vigente y MUST excluir AnalytIA de los catálogos y accesos visibles. Las rutas internas heredadas de AnalytIA MUST redirigir al destino equivalente de ImpactIA sin crear dos módulos distintos.

#### Scenario: Presentación del catálogo actualizado
- **WHEN** una persona abre una superficie que enumera módulos
- **THEN** el sistema muestra ImpactIA y no presenta AnalytIA como opción independiente

#### Scenario: Acceso mediante enlace heredado
- **WHEN** una persona abre una ruta interna válida de AnalytIA
- **THEN** el sistema redirige al dashboard equivalente de ImpactIA y conserva el contexto de navegación aplicable

### Requirement: Alcance de módulos futuros
El sistema MUST mantener ConnectIA y ResearchIA fuera del catálogo vigente hasta que un cambio posterior defina y apruebe sus requisitos.

#### Scenario: Enumeración de módulos disponibles
- **WHEN** una persona consulta el menú o el dashboard principal
- **THEN** el sistema no presenta ConnectIA ni ResearchIA como módulos disponibles

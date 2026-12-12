# dynamic-navigation Specification

## Purpose

Proveer navegación persistente, jerárquica y autorizada para que RATIO comparta un sidebar global y permita que cada módulo mantenga un menú superior independiente sin enlaces duplicados en la interfaz.

## Requirements

### Requirement: Definiciones de navegación persistentes
El sistema MUST conservar de forma persistente los menús y sus elementos con alcance, módulo asociado, clave estable, etiqueta, ruta interna, icono, orden, estado habilitado, elemento padre y permiso requerido. Los cambios válidos MUST sobrevivir reinicios y reflejarse al volver a resolver la navegación.

#### Scenario: Carga posterior a un reinicio
- **WHEN** la aplicación reinicia después de guardar una definición válida
- **THEN** el sistema vuelve a presentar el mismo menú y orden desde la fuente persistente

#### Scenario: Elemento deshabilitado
- **WHEN** un elemento de navegación está marcado como deshabilitado
- **THEN** el sistema lo excluye del menú resuelto sin eliminar sus datos ni los de otros módulos

### Requirement: Sidebar global compartido
El sistema MUST resolver un único sidebar global para el dashboard principal y todos los dashboards de módulo. El sidebar MUST incluir los accesos habilitados del catálogo vigente y MUST conservar estructura, orden y comportamiento al navegar entre módulos.

#### Scenario: Cambio entre módulos
- **WHEN** una persona navega desde un módulo hacia otro
- **THEN** el sistema mantiene el mismo sidebar global y actualiza únicamente su estado activo

#### Scenario: Módulo deshabilitado
- **WHEN** un módulo deja de estar habilitado en la navegación global
- **THEN** el sistema oculta su acceso del sidebar sin alterar los menús superiores de otros módulos

### Requirement: Menú superior independiente por módulo
Cada módulo vigente MUST resolver su propio menú superior persistente. Sus elementos y submenús MUST pertenecer únicamente a ese módulo y MUST reemplazarse al cambiar de dashboard sin mezclarse con herramientas de otro módulo.

#### Scenario: Apertura de un módulo
- **WHEN** una persona abre el dashboard de GovernIA
- **THEN** el sistema presenta el menú superior configurado para GovernIA y no incorpora herramientas de los demás módulos

#### Scenario: Cambio de módulo activo
- **WHEN** una persona cambia desde GovernIA hacia VitaeIA
- **THEN** el sistema sustituye el menú superior por la configuración independiente de VitaeIA y conserva el sidebar global

### Requirement: Menús y submenús jerárquicos
El sistema MUST construir los menús desde relaciones padre-hijo persistentes y MUST ordenar hermanos por posición explícita y clave estable de desempate. Un elemento con hijos MUST exponerlos como submenú accesible; un elemento sin hijos MUST funcionar como destino directo.

#### Scenario: Apertura de un submenú
- **WHEN** una persona activa un elemento habilitado que contiene hijos visibles
- **THEN** el sistema despliega sus hijos en el orden configurado y comunica el estado expandido

#### Scenario: Navegación por teclado
- **WHEN** una persona recorre un menú o submenú con teclado
- **THEN** el sistema permite abrir, cerrar, enfocar y activar sus elementos sin perder el foco

#### Scenario: Elementos con la misma posición
- **WHEN** dos elementos hermanos tienen el mismo valor de orden
- **THEN** el sistema aplica la clave estable como desempate y produce siempre el mismo orden

### Requirement: Resolución autorizada en servidor
El sistema MUST resolver en servidor la navegación visible según usuario, permisos, módulo habilitado y contexto académico activo. Un elemento padre sin hijos autorizados y sin destino propio MUST omitirse. Ocultar un enlace MUST acompañar, pero no sustituir, la autorización de su ruta de destino.

#### Scenario: Elemento sin permiso
- **WHEN** el usuario no posee el permiso requerido por un elemento
- **THEN** el sistema omite ese elemento y sus descendientes no autorizados de la respuesta de navegación

#### Scenario: Acceso directo no autorizado
- **WHEN** un usuario intenta abrir directamente una ruta que su menú filtrado no permite
- **THEN** el sistema rechaza el acceso aplicando la autorización de la ruta

#### Scenario: Padre vacío después del filtrado
- **WHEN** todos los hijos de un agrupador quedan ocultos y el agrupador no tiene destino
- **THEN** el sistema omite el agrupador para no presentar un submenú vacío

### Requirement: Estado activo derivado de la ruta
El sistema MUST calcular el elemento activo desde la ruta solicitada y MUST seleccionar la coincidencia válida más específica. Cuando el elemento activo sea descendiente, sus ancestros MUST mostrarse expandidos y semánticamente relacionados con la página actual.

#### Scenario: Ruta principal de una herramienta
- **WHEN** la ruta actual coincide exactamente con un elemento visible
- **THEN** el sistema marca ese elemento como activo y comunica la página actual

#### Scenario: Ruta interna anidada
- **WHEN** la ruta actual pertenece a una página descendiente de una herramienta visible
- **THEN** el sistema activa la coincidencia más específica y expande sus ancestros

#### Scenario: Ruta pública de SyllabIA
- **WHEN** una persona abre `/syllabia` y la configuración histórica contiene `/modulos/syllabia`
- **THEN** el resolver normaliza la coincidencia al destino público `/syllabia`, marca SyllabIA como actual y expande su grupo

#### Scenario: Estado actual con acento del módulo
- **WHEN** un elemento del sidebar coincide con la ruta actual
- **THEN** se presenta con fondo claro del tono del módulo, texto de contraste y una franja lateral interna de 6 px del tono principal, sin borde

#### Scenario: Sidebar expandido en SyllabIA
- **WHEN** una persona entra al espacio de trabajo de SyllabIA
- **THEN** el sidebar permanece expandido y muestra la etiqueta del módulo actual junto con su contexto de navegación

### Requirement: Integridad de configuraciones de navegación
El sistema MUST rechazar claves duplicadas dentro del mismo menú, ciclos jerárquicos, padres de otro menú, rutas externas no aprobadas y asociaciones incompatibles entre alcance y módulo. Una definición inválida MUST permanecer fuera de la navegación publicada.

#### Scenario: Relación jerárquica circular
- **WHEN** una configuración intenta convertir un elemento en descendiente de sí mismo
- **THEN** el sistema rechaza el cambio y conserva la jerarquía válida anterior

#### Scenario: Elemento superior asociado al módulo incorrecto
- **WHEN** un elemento se asocia a un menú superior de otro módulo
- **THEN** el sistema rechaza la asociación sin afectar los menús publicados

#### Scenario: Ruta externa no aprobada
- **WHEN** una definición usa un destino externo que no está permitido explícitamente
- **THEN** el sistema impide su publicación como enlace de navegación interno

### Requirement: Navegación inicial de la suite
El sistema MUST proporcionar datos iniciales idempotentes para el sidebar global con los ocho módulos vigentes y para el menú superior independiente de cada módulo. Ejecutar nuevamente la inicialización MUST actualizar por claves estables sin crear duplicados.

#### Scenario: Base de datos sin navegación
- **WHEN** se inicializa una base de datos que no contiene definiciones de navegación
- **THEN** el sistema crea el sidebar global y los ocho menús superiores con sus herramientas iniciales

#### Scenario: Inicialización repetida
- **WHEN** se ejecuta nuevamente la carga inicial sobre registros existentes
- **THEN** el sistema concilia por claves estables y mantiene una única definición de cada menú y elemento

### Requirement: Degradación segura de navegación
El sistema MUST mostrar una navegación mínima segura cuando la configuración persistente falte o no pueda resolverse. La degradación MUST permitir volver al dashboard y acceder a la cuenta, MUST informar la indisponibilidad y MUST evitar inventar accesos o ampliar permisos.

#### Scenario: Menú superior ausente
- **WHEN** un módulo habilitado no tiene un menú superior válido
- **THEN** el sistema conserva el sidebar global, informa que sus herramientas no están disponibles y no mezcla herramientas de otro módulo

#### Scenario: Fallo al resolver la navegación global
- **WHEN** la fuente persistente del sidebar no está disponible
- **THEN** el sistema muestra únicamente la navegación mínima segura y registra el fallo para diagnóstico

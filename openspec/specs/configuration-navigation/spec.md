# configuration-navigation Specification

## Purpose

Organiza las opciones de configuración en rutas identificables y mantiene accesibles los enlaces institucionales existentes durante la consolidación de rutas.

## Requirements

### Requirement: Ruta dedicada para cada opción de configuración
El sistema MUST ofrecer una ruta dedicada para cada opción del menú de configuración y mostrar esa opción como activa al acceder a su página.

#### Scenario: Abrir una opción desde el menú
- **WHEN** una persona selecciona una opción de configuración en el menú lateral
- **THEN** el sistema abre su ruta dedicada bajo `/configuracion/<opcion>` y marca la opción como activa

#### Scenario: Abrir directamente una opción
- **WHEN** una persona autenticada solicita directamente la ruta de una opción de configuración
- **THEN** el sistema muestra la página de esa opción y conserva sus controles de acceso

### Requirement: Rutas canónicas para gestión institucional
El sistema MUST ubicar la gestión personal completa de IES y la administración del catálogo MEN/CNA bajo la sección de configuración institucional, con rutas distintas según la función.

#### Scenario: Gestionar asociaciones personales
- **WHEN** un usuario abre la gestión de sus instituciones desde Configuración
- **THEN** el sistema abre `/configuracion/instituciones` y presenta el flujo de selección, asociaciones y programas permitidos para la cuenta

#### Scenario: Administrar catálogo institucional
- **WHEN** un superadministrador abre la gestión global del catálogo
- **THEN** el sistema abre `/configuracion/instituciones/catalogo` y permite las operaciones administrativas autorizadas

#### Scenario: Abrir detalle del catálogo
- **WHEN** un superadministrador abre una institución desde el catálogo administrativo
- **THEN** el sistema muestra su detalle bajo `/configuracion/instituciones/catalogo/<id>`

### Requirement: Compatibilidad con rutas institucionales anteriores
El sistema MUST conservar accesibles las rutas institucionales anteriores mediante redirecciones a sus destinos canónicos, sin ampliar permisos.

#### Scenario: Abrir selección institucional desde la ruta anterior
- **WHEN** un usuario solicita `/instituciones`
- **THEN** el sistema redirige a `/configuracion/instituciones` y conserva los parámetros de búsqueda compatibles

#### Scenario: Abrir detalle institucional desde la ruta anterior
- **WHEN** un usuario solicita `/instituciones/<id>`
- **THEN** el sistema redirige a `/configuracion/instituciones/<id>` y conserva el identificador

#### Scenario: Abrir la gestión desde la ruta anterior
- **WHEN** un usuario solicita `/gestion-ies`
- **THEN** el sistema redirige a `/configuracion/instituciones`

#### Scenario: Abrir la administración desde la ruta anterior
- **WHEN** un usuario solicita `/admin/instituciones` o uno de sus detalles
- **THEN** el sistema redirige al catálogo administrativo canónico, conservando el identificador y los parámetros compatibles

### Requirement: Revisión de dominios oculta temporalmente
El sistema MUST conservar la revisión de dominios protegida para superadministradores y omitir sus enlaces de la navegación visible mientras esté oculta.

#### Scenario: Navegar por Configuración como superadministrador
- **WHEN** un superadministrador abre el sidebar o el catálogo institucional
- **THEN** el sistema no muestra un enlace a la revisión de dominios

#### Scenario: Acceder directamente a la revisión de dominios
- **WHEN** un superadministrador solicita la ruta de revisión de dominios directamente
- **THEN** el sistema conserva la protección administrativa y muestra la bandeja de revisión

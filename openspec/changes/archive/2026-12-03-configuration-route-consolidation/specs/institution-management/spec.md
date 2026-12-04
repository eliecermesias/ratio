# Spec Delta

## MODIFIED Requirements

### Requirement: Acceso desde el menú lateral
El sistema MUST mostrar a todo docente autenticado un enlace `Instituciones` en el menú lateral, o en su equivalente responsive, que dirija a la gestión de sus IES y programas.

#### Scenario: Docente abre Instituciones desde el menú
- **WHEN** un docente selecciona `Instituciones` en la navegación lateral
- **THEN** el sistema abre `/configuracion/instituciones` y marca el enlace como activo dentro de esa sección

#### Scenario: Onboarding incompleto
- **WHEN** el docente aún no ha seleccionado al menos una IES y un programa
- **THEN** el enlace muestra un indicador de configuración pendiente y `/configuracion/instituciones` presenta el flujo para completarla

#### Scenario: Docente sin permisos administrativos
- **WHEN** un docente accede a `/configuracion/instituciones` sin permisos globales
- **THEN** el sistema muestra sus selecciones y el catálogo permitido sin controles de sincronización ni administración

#### Scenario: Superadministrador abre la sección
- **WHEN** un superadministrador accede a `/configuracion/instituciones`
- **THEN** el sistema muestra además un enlace protegido a las funciones administrativas autorizadas que abre `/configuracion/instituciones/catalogo`

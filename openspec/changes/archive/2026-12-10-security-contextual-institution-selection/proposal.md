# Proposal

## Why

RATIO ya cuenta con asignaciones y autorización institucional, pero todavía no ofrece un módulo administrativo para gestionar usuarios, perfiles, responsabilidades y permisos de forma visible y coherente. Además, el contexto de IES debe resolverse inmediatamente después del inicio de sesión para evitar mezclas entre instituciones y permitir que CurricIA opere sobre una sola IES activa.

## What Changes

- Crear un módulo de Seguridad para administrar usuarios, perfiles institucionales, responsabilidades y permisos.
- Permitir perfiles de plataforma e institucionales, manteniendo separados los perfiles globales de superadministración/desarrollo.
- Asociar permisos a responsabilidades y responsabilidades a perfiles, evitando conceder permisos por el nombre de un cargo.
- Asignar perfiles a usuarios con institución, alcance, vigencia, estado y auditoría.
- Implementar una pantalla posterior al inicio de sesión para seleccionar la IES activa cuando corresponda y cargar sus preferencias, módulos y permisos.
- Seleccionar automáticamente la única IES disponible, mostrando una transición breve de preparación del espacio.
- Mantener la posibilidad de cambiar de IES desde el contexto global de la plataforma, con auditoría e invalidación de datos derivados.
- **BREAKING** Eliminar el selector de institución dentro de CurricIA; CurricIA utilizará la IES activa y conservará únicamente el selector de programas asociados a ella.
- Crear una navegación lateral propia para Seguridad, consistente con el menú de Configuración: rutas dedicadas, estado activo, colapso, versión móvil, accesibilidad, Heroicons y tooltips en modo reducido.

## Capabilities

### New Capabilities

- `security-governance`: Administración de usuarios, perfiles, responsabilidades, permisos, asignaciones y auditoría.
- `institution-context-selection`: Selección inicial y cambio controlado de la IES activa, carga de preferencias y aislamiento contextual de módulos.

### Modified Capabilities

- `configuration-navigation`: Incorporar la entrada al módulo Seguridad y conservar un patrón de navegación lateral coherente con Configuración.

## Impact

- Afecta el esquema Prisma y las migraciones relacionadas con perfiles, permisos, asignaciones y contexto activo.
- Afecta el flujo Auth.js/post-login, `UserActiveContext`, navegación global, layout lateral y resolución de capacidades.
- Afecta CurricIA, especialmente sus selectores institucionales y consultas de programas.
- Requiere nuevas páginas, Server Actions, APIs o servicios de administración y pruebas de autorización, aislamiento multi-IES, responsive y accesibilidad.
- Reutiliza los Heroicons y los patrones visuales existentes en `DashboardLayout`, `ResponsiveSidebarFrame` y Configuración.

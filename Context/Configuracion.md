# Configuración — contexto del módulo

## Propósito

Configuración es el módulo administrativo que establece el contexto institucional y los catálogos compartidos sobre los que operan los demás módulos de RATIO.

Su función es parametrizar la realidad de cada IES sin convertir la configuración en una autorización implícita.

## Responsabilidades

- administrar IES, sedes, facultades y programas académicos;
- mantener cursos maestros, períodos académicos y calendarios;
- conservar códigos oficiales, SNIES, modalidad, nivel y estado;
- administrar el contexto institucional activo de la sesión;
- gestionar conexiones y catálogos de proveedores de IA;
- resolver navegación modular según configuración y permisos;
- sincronizar el catálogo oficial institucional con evidencia y auditoría.

## Multi-IES y contexto activo

Una cuenta individual puede estar vinculada a varias IES y seleccionar una IES activa. Una cuenta corporativa queda limitada a la IES asignada y no puede cambiar de institución desde su configuración.

Con una sola IES disponible, puede seleccionarse automáticamente; con varias, se solicita selección. El contexto se conserva en `UserActiveContext` y su cambio invalida datos y filtros derivados del contexto anterior.

`UserInstitution` y `UserProgram` expresan membresía o selección personal. No conceden por sí solos autoría, aprobación, publicación ni acceso privado.

Los módulos deben obtener la IES desde el contexto activo y validar pertenencia y estado. Un `institutionId` recibido desde el cliente es solo un dato no confiable.

## Catálogo institucional

El catálogo oficial usa como fuente principal los conjuntos públicos del SNIES/MEN. La sincronización normaliza nombres, NIT, códigos, sedes, sectores, niveles, modalidades y estados; conserva versión, huella, conteos, errores y auditoría.

Una fuente incompleta o una caída superior al umbral definido debe fallar antes de aplicar cambios. Las ausencias en la fuente se registran para revisión y no desactivan masivamente registros activos. Las corridas repetidas con la misma huella son idempotentes.

La sincronización automática se ejecuta mediante rutas internas protegidas y un worker persistente. Los tokens operativos viven en el gestor de secretos del despliegue, nunca en el navegador ni en archivos de contexto.

## Configuración de IA

Las cuentas y claves de proveedores de IA se configuran por separado de la identidad federada. Google y Microsoft pueden servir como proveedores de inicio de sesión, pero no conceden acceso a Copilot, Gemini, Moodle ni a otros servicios.

Una conexión de IA debe tener proveedor, estado, alcance institucional o global, credenciales protegidas y auditoría. Las claves no deben aparecer en respuestas, logs, repositorio ni documentos de contexto.

## Navegación

La navegación global y los topbar modulares se almacenan como configuración versionada. El servidor valida rutas, orden, permisos requeridos y grupos vacíos; el cliente recibe únicamente el árbol autorizado.

Ocultar un enlace no concede ni revoca permisos. Las rutas y acciones mantienen sus propias guardas. Las mutaciones deben invalidar la caché de navegación después de confirmar la transacción.

## Regla de diseño

Configuración define el contexto y los datos base; no debe absorber reglas de negocio de CurricIA, SyllabIA u otros módulos. Cada módulo conserva sus textos, operaciones, permisos y validaciones específicas.


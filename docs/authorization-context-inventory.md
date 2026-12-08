# Inventario de autorización institucional

## Estado observado

La aplicación ya mantiene una identidad única, membresías `UserInstitution`, selecciones `UserProgram` y un `UserActiveContext`. Antes de este cambio, `src/lib/curricia/access.ts` usa la membresía a programa como límite principal para CurricIA. El contexto activo valida que la institución esté vinculada, pero no resuelve una responsabilidad institucional ni una asignación docente.

## Superficies principales

| Superficie | Recurso | Acción | Comprobación actual | Política objetivo |
| --- | --- | --- | --- | --- |
| `src/app/curricia/page.tsx` | Programa/malla | Consulta | `getCurriciaPrograms` por `UserProgram` | IES activa + responsabilidad/asignación de consulta + pertenencia del programa |
| `src/app/curricia/actions.ts` | Malla, curso, prerrequisito | Crear/editar/eliminar/publicar | `requireProgramScope` y validaciones de IDs | Permiso curricular explícito por responsabilidad y alcance |
| `src/app/curricia/document-actions.ts` | Documento curricular | Crear/editar/transicionar/referenciar | `requireProgramScope` | Permiso documental explícito por responsabilidad y alcance |
| `src/app/api/curricia/context/route.ts` | Contexto curricular | Lectura | sesión + programa seleccionado | Mismo resolvedor que páginas y acciones |
| `src/app/api/curricia/course-documents/[id]/route.ts` | Archivo de curso | Descarga | relación del curso + `requireProgramScope` | Propiedad del recurso + autorización efectiva antes de leer ruta física |
| `src/app/configuracion/instituciones/actions.ts` | IES/programas personales | Selección/cambio de contexto | membresía activa | Mantener como membresía/selección, nunca como permiso curricular implícito |
| `src/lib/catalog/membership.ts` | Institución activa | Resolver tenant | `UserInstitution` + estado de IES | Añadir responsabilidad, alcance y vigencia cuando la operación sea sensible |
| `src/lib/navigation/resolver.ts` | Navegación | Visibilidad | permisos globales | Permisos efectivos del contexto; la UI no reemplaza autorización de servidor |

## Reglas de no confianza

- `institutionId`, `programId`, `courseId`, `mapId` y `documentId` recibidos desde formularios, URLs o APIs son datos no confiables.
- La institución activa es un contexto de navegación, no una concesión de permisos.
- `UserInstitution` y `UserProgram` expresan membresía o selección personal; las capacidades requieren asignaciones vigentes.
- Toda descarga, exportación y llamada a IA debe resolver primero el recurso y su institución antes de acceder al contenido.

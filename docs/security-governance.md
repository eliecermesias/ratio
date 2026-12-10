# Seguridad y gobierno de acceso

RATIO separa cuatro conceptos:

- **Membresía**: indica que una cuenta está vinculada a una IES; no concede por sí sola permisos académicos.
- **Perfil**: agrupa responsabilidades para una institución o para la plataforma.
- **Responsabilidad**: representa una función verificable y tiene permisos explícitos asociados.
- **Permiso**: autoriza una acción concreta, como consultar o publicar una malla.

La autorización efectiva se resuelve así:

```text
usuario -> perfil -> responsabilidad -> permiso
                         |
                    IES + alcance + vigencia
```

`SUPERADMIN` y `DEVELOPER` son roles globales de plataforma y no deben modelarse como responsabilidades institucionales comunes. Los usuarios institucionales solo reciben capacidades dentro de la IES, programa, curso o documento asignado.

## Operación

Todos los usuarios pueden consultar `Seguridad > Mi acceso`. La administración de usuarios, perfiles, responsabilidades, permisos, asignaciones y auditoría requiere la capacidad correspondiente. Las acciones se validan en el servidor, aunque la interfaz las oculte o muestre como solo consulta.

Las asignaciones deben conservar institución, alcance, fechas, estado, asignador y auditoría. Una asignación vencida o revocada no habilita nuevas operaciones. Tampoco se permite la autoasignación ni la delegación fuera del alcance autorizado.

## Gestión de responsabilidades y permisos

En `Seguridad > Responsabilidades`, una persona autorizada puede crear y editar responsabilidades institucionales, activar o desactivar su uso y asociar permisos mediante la tabla normalizada `ResponsibilityPermission`. El código es único, estable y se valida en el servidor; una responsabilidad desactivada conserva su historial y no participa en la resolución de autorización.

Los permisos se asignan únicamente a responsabilidades. El selector de permisos permite buscar y filtrar por módulo, conserva las selecciones existentes y registra cada sincronización en auditoría. En `Seguridad > Perfiles`, los perfiles institucionales pueden editar sus responsabilidades con el mismo control de alcance; los perfiles de plataforma permanecen protegidos.

El catálogo de perfiles institucionales es global y compartido entre las IES: `Rector`, `Vicerrector`, `Decano`, `Director de programa` y `Docente`. Solo existe un perfil `Docente`; categorías como tiempo completo, medio tiempo, hora cátedra u ocasional pertenecen a la gestión de docentes de PlaneIA, no al perfil de seguridad.

La interfaz es solo una ayuda operativa: cada acción vuelve a validar la IES activa, el permiso `security.responsibilities.manage`, el estado de la responsabilidad y la pertenencia del perfil. El arreglo legado `InstitutionalResponsibility.permissions` no se usa para autorizar; la migración inicial lo copia a la relación normalizada para conservar los permisos existentes.

## Contexto institucional

Después del inicio de sesión, la plataforma establece una IES activa. Con una sola IES disponible puede seleccionarla automáticamente; con varias, solicita la selección. El cambio se conserva en `UserActiveContext`, se audita y obliga a invalidar datos derivados del contexto anterior.

Los módulos no deben aceptar la IES como autorización proveniente de un parámetro del cliente. CurricIA recibe la IES del contexto activo y solo filtra los programas asociados a ella.

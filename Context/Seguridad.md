# Seguridad y gobierno de acceso — contexto transversal

## Modelo de autorización

RATIO separa cuatro conceptos:

```text
identidad → membresía → perfil → responsabilidad → alcance → permiso → recurso
```

- **Membresía:** vincula una cuenta con una IES; no concede por sí sola capacidades académicas.
- **Perfil:** agrupa responsabilidades para una IES o para la plataforma.
- **Responsabilidad:** representa una función verificable, con vigencia y alcance.
- **Permiso:** autoriza una acción concreta sobre un módulo o recurso.
- **Alcance:** delimita IES, facultad, programa, curso o documento.

`SUPERADMIN` y `DEVELOPER` son roles globales de plataforma. No deben modelarse como responsabilidades institucionales comunes.

## Resolución efectiva

Una operación sensible solo está autorizada cuando la identidad autenticada tiene una asignación vigente, dentro de la IES activa, con responsabilidad, alcance y permiso compatibles con el recurso y la acción.

La cadena se valida en servidor para páginas, APIs, Server Actions, archivos, exportaciones y servicios de IA. La interfaz puede ocultar acciones, pero nunca sustituye la guardia del servidor.

Los identificadores recibidos por URL, formulario o API (`institutionId`, `programId`, `courseId`, `mapId`, `documentId`) son datos no confiables. Deben resolverse contra sesión, contexto activo, pertenencia del recurso, asignación vigente y permiso efectivo.

## Perfiles y responsabilidades

El catálogo institucional comparte un único perfil `Docente`. Categorías laborales como tiempo completo, medio tiempo, hora cátedra u ocasional pertenecen a la gestión docente de PlaneaIA, no al perfil de seguridad.

Las responsabilidades tienen código único y estable. Una responsabilidad desactivada conserva historial, pero no participa en nuevas decisiones de autorización. Los permisos se asignan a responsabilidades mediante la relación normalizada `ResponsibilityPermission`.

No se permite autoasignación ni delegación fuera del alcance autorizado. Una asignación vencida o revocada no habilita nuevas operaciones.

## Contexto institucional

El cambio de IES activa se conserva en `UserActiveContext`, se audita y debe invalidar datos derivados del contexto anterior. Un módulo nunca debe confiar en una IES enviada únicamente por el cliente.

La pertenencia personal permite descubrir o seleccionar contexto; la capacidad privada requiere responsabilidad o asignación docente compatible. La función `DOCENTE` amplía lectura curricular, pero no permite editar, aprobar o publicar.

## Auditoría y privacidad

Cada decisión sensible debe poder rastrearse con actor, institución, responsabilidad, alcance, recurso, acción, resultado y motivo técnico seguro.

Una denegación debe responder en español sin confirmar la existencia de recursos fuera del alcance. Los logs y errores no deben revelar secretos, tokens, contraseñas, rutas físicas privadas ni contenido curricular no autorizado.

Las credenciales se almacenan fuera del repositorio, con variables de entorno o gestor de secretos. Los archivos de contexto son documentación funcional y nunca deben contener contraseñas, tokens, claves API o datos personales innecesarios.

## Regla para SyllabIA

SyllabIA puede utilizar únicamente el contexto curricular vigente que el servidor entregue para la IES, programa, curso y documento autorizados. La IA no puede ampliar alcance, inferir permisos, consultar otras IES ni acceder a documentos obsoletos mediante una instrucción del usuario.


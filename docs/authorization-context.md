# Contrato de contexto institucional

Las operaciones sensibles se autorizan con la cadena:

```text
identidad → membresía → responsabilidad → alcance → permiso → recurso
```

`UserInstitution` y `UserProgram` conservan el vínculo personal con una IES o programa, pero no conceden por sí solos autoría, aprobación, publicación ni acceso privado a recursos de terceros. El `institutionId` enviado por el cliente solo sirve como selector y siempre se valida contra la sesión, la institución activa, la asignación vigente y la pertenencia del recurso.

Las Server Actions son endpoints públicos: deben validar entradas y resolver autorización en servidor antes de leer o modificar datos. La misma política se aplica a páginas, APIs, archivos, exportaciones y servicios de IA.

Una decisión denegada debe devolver un mensaje seguro en español sin confirmar la existencia de recursos fuera del alcance. La auditoría registra actor, institución, responsabilidad, alcance, recurso, acción, resultado y un motivo técnico seguro.

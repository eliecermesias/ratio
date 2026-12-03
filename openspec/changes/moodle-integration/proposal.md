# Propuesta

## Por qué

Las IES operan una o varias plataformas Moodle y pueden separar pregrado y posgrado en instancias distintas o en una misma instalación. RATIO necesita permitir que cada usuario acceda al Moodle autorizado de su contexto institucional sin mezclar cursos, credenciales ni datos entre IES.

## Qué cambia

- Permitir registrar varias instancias Moodle por IES con URL, versión, estado, método de integración y alcance académico.
- Representar instancias exclusivas de pregrado o posgrado y admitir una instancia compartida donde el nivel se determine al vincular cursos y programas.
- Permitir conexiones por usuario mediante OAuth 2 cuando el Moodle lo soporte y mediante servicios web configurados por la institución como alternativa compatible.
- Restringir las cuentas corporativas a las instancias de su única IES y permitir que las cuentas individuales conecten una instancia por cada IES vinculada y activa.
- Consultar los cursos que el usuario puede ver en Moodle, vincularlos con programas de RATIO y ofrecer acceso directo a la plataforma de origen.
- Cifrar tokens y secretos, no enviarlos al cliente y revocar una conexión sin eliminar el historial mínimo de auditoría.
- Mostrar estados claros cuando una IES no haya configurado la integración, el usuario no tenga acceso o Moodle esté temporalmente indisponible.
- Integrar la experiencia personal en Configuración > Moodle e integraciones, conservando la administración institucional de instancias en su ámbito autorizado.
- Dejar fuera del primer alcance la importación de calificaciones, la copia masiva de contenidos y las mutaciones de cursos dentro de Moodle.

## Capacidades

### Capacidades nuevas

- `moodle-integration`: Registro de instancias Moodle por IES, conexiones autorizadas por usuario, clasificación por nivel y vinculación segura de cursos con programas de RATIO.

### Capacidades modificadas

Ninguna.

## Impacto

- Persistencia: instancias Moodle, alcances de nivel, conexiones de usuario, cursos remotos y vínculos con programas académicos.
- Integraciones: clientes OAuth 2 y servicios web Moodle con capacidades detectadas por versión/configuración.
- Seguridad: tokens cifrados, aislamiento por usuario e institución, permisos mínimos, revocación y auditoría sin contenido sensible.
- Interfaz: entrada Moodle e integraciones en Configuración, administración institucional de instancias, conexión personal, estados de salud, selector pregrado/posgrado y cursos enlazados.
- Operación: registro previo de RATIO en cada Moodle o habilitación de servicios web por su administración; RATIO no asume acceso administrativo automático.
- Pruebas: múltiples IES, múltiples instancias, nivel compartido/separado, denegación entre tenants, expiración de tokens y fallos remotos.

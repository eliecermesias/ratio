# Tasks

## 1. Modelo institucional

- [x] 1.1 Crear la entidad de facultad por IES y la relación opcional programa-facultad; verificar `npx prisma format` y `npx prisma generate`.
- [x] 1.2 Aplicar la migración PostgreSQL y verificar `npx prisma migrate deploy`.

## 2. Autorización y CurricIA

- [x] 2.1 Resolver programas visibles para rector/vicerrector, decano y director usando sus alcances vigentes; verificar compilación TypeScript.
- [x] 2.2 Validar `FACULTY` y `PROGRAM` contra la IES y contra el programa solicitado en todas las acciones curriculares; verificar la prueba de integración de CurricIA.
- [x] 2.3 Mantener lectura y edición coherentes con el alcance del programa seleccionado; verificar que la autorización de edición no dependa de un permiso global sin contexto.

## 3. Administración de alcances

- [x] 3.1 Exponer facultades y programas como opciones de alcance al asignar perfiles desde Seguridad; verificar lint y pruebas de interfaz.
- [x] 3.2 Documentar clasificación pendiente de facultades y el comportamiento de programas sin facultad; verificar este cambio OpenSpec.
- [x] 3.3 Incorporar la página y el ítem de menú de Facultades para crear facultades y clasificar programas; verificar la migración de navegación y el flujo de formulario.

## 4. Verificación

- [x] 4.1 Ejecutar `npx tsc --noEmit`, `npm run lint`, `npm run test:interface` y `node --test --test-concurrency=1 tests/integration/curricia.test.ts`.

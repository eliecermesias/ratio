# Tasks

## 1. Modelo y persistencia

- [x] 1.1 Definir los modelos Prisma de definición de curso, versiones, referencias a CurricIA, perfiles, criterios de dominio y eventos; verificar con `npx prisma validate`.
- [x] 1.2 Crear la migración aditiva con índices para IES, programa, curso, fuente, estado y versión; verificar con `npx prisma migrate status` en una base de prueba.
- [x] 1.3 Implementar pruebas de persistencia que confirmen aislamiento entre IES, referencias obligatorias a fuentes y ausencia de `academicPeriod` como dimensión de la definición; verificar con `npm run test:integration`.

## 2. Servicio de contexto y dominio

- [x] 2.1 Reutilizar el resolvedor autorizado de `curricia-context.v1` para leer malla, documento, competencias, objetivos y RA sin duplicarlos; verificar IES activa, responsabilidad, alcance y fuente vigente.
- [x] 2.2 Implementar creación de borrador con referencias a malla y documento fuente, contenidos propios, perfiles de ingreso/salida y criterios de dominio; verificar rechazo sin contexto vigente.
- [x] 2.3 Implementar asociaciones de actividades y evidencias a identificadores de CurricIA sin copiar sus descripciones; verificar que la fuente permanezca intacta.
- [x] 2.4 Retirar la validación de mercado del dominio y del editor; verificar que SyllabIA no la exponga ni la persista.
- [x] 2.5 Implementar detección de fuente desactualizada y versionamiento de la definición; verificar que una nueva versión de CurricIA no sobrescriba contenido propio.
- [x] 2.6 Implementar estados `DRAFT`, `IN_REVIEW`, `APPROVED` y `PUBLISHED` con permisos, alcance y auditoría; verificar transiciones válidas e inválidas.
- [x] 2.7 Añadir pruebas de separación que intenten modificar malla, competencias, objetivos, RA, períodos, sesiones o calificaciones desde SyllabIA; verificar que las operaciones sean rechazadas.

## 3. Contratos y superficies de servidor

- [x] 3.1 Definir el contrato `syllabia-course-definition.v1` con contenido propio, perfiles, criterios y referencias autorizadas; verificar que no exponga modelos Prisma, secretos ni rutas físicas.
- [x] 3.2 Implementar acciones o rutas de lectura, creación y transición con validación de entrada, autorización en servidor y mensajes seguros en español; verificar acceso directo fuera de la interfaz.
- [x] 3.3 Preparar contratos de consumo para PlaneaIA y EvalIA; verificar que PlaneaIA reciba definiciones publicadas y EvalIA reciba criterios de dominio sin obtener propiedad de la fuente.
- [x] 3.4 Registrar auditoría para lectura sensible, creación, edición, publicación, rechazo y fuente desactualizada; verificar actor, IES, alcance, recurso, acción, resultado y fecha.

## 4. Interfaz SyllabIA

- [x] 4.1 Crear la ruta `/syllabia` directamente bajo `src/app`, con la misma composición visual, shell, componentes, tipografía, espaciado y patrones responsive de CurricIA; verificar navegación y pruebas de interfaz existentes.
- [x] 4.2 Aplicar únicamente los tokens de marca de SyllabIA (`#13AE69`, `#087B49`, `#E8F8F0`) sobre los patrones visuales heredados de CurricIA; verificar contraste y que el color no sea el único indicador.
- [x] 4.3 Construir la vista de contexto CurricIA en solo lectura y el editor table-grid de contenidos/metodologías/actividades, perfiles enriquecidos y criterios de dominio; verificar labels, campos obligatorios y estados vacío/carga/éxito/error.
- [x] 4.4 Asegurar teclado, foco visible, resumen de errores enfocable, objetivos táctiles, lectura móvil sin scroll horizontal y `prefers-reduced-motion`; verificar manualmente en 375, 768, 1024 y 1440 px.
- [x] 4.5 Añadir pruebas de interfaz para crear, continuar, detectar fuente desactualizada y bloquear acciones fuera de alcance; verificar con `npm run test:interface`.
- [x] 4.6 Documentar que CurricIA conserva la malla y SyllabIA administra el documento del curso, incluyendo caracterización, acciones condicionadas por existencia y edición/eliminación controladas.

## 5. Integración y verificación

- [x] 5.1 Añadir escenarios de integración para dos IES, fuentes actualizadas/desactualizadas y perfiles de dominio; verificar aislamiento con `npm run test:integration`.
- [x] 5.2 Ejecutar `npm run test:unit`, `npm run test:integration`, `npm run test:interface`, `npx tsc --noEmit` y `npm run lint`; corregir regresiones sin ampliar el alcance.
- [x] 5.3 Validar los artefactos OpenSpec con `openspec validate syllabia-implementation-context --type change --strict` y comprobar coherencia entre propuesta, spec, diseño y tareas.

## Workflow follow-up

- Revisar la propuesta actualizada antes de iniciar implementación.
- Ejecutar el flujo `openspec apply` en una solicitud posterior.
- Verificar y archivar el cambio únicamente después de completar pruebas y revisión funcional.

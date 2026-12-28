# Tasks

## 1. Modelo del marco curricular

- [ ] 1.1 Diseñar y validar los modelos Prisma para marco curricular, versiones de perfil de egreso y relaciones jerárquicas; verificar con `npx prisma validate`.
- [ ] 1.2 Crear la migración PostgreSQL con aislamiento por IES/programa, auditoría e índices; verificar con `npx prisma migrate deploy` en una base de prueba.
- [ ] 1.3 Implementar servicios de autorización y versionamiento del marco; verificar rechazo de referencias de otra IES/programa y conservación de versiones históricas.
- [ ] 1.4 Añadir pruebas unitarias para perfil, competencias, objetivos, OA, RA, versiones y relaciones; verificar con `npm run test:unit`.

## 2. Perfil, referencias y trazabilidad curricular

- [ ] 2.1 Implementar el flujo de perfil de egreso y sus versiones; verificar creación, edición, publicación y lectura histórica.
- [ ] 2.2 Extender el catálogo para objetivos específicos/OA y derivación hacia RA; verificar relaciones múltiples, referencias inactivas y ciclos inválidos.
- [ ] 2.3 Implementar tablas y modales para consultar la jerarquía perfil → competencia → objetivo/OA → RA; verificar navegación por teclado, foco visible y estados vacíos.
- [ ] 2.4 Documentar la nomenclatura canónica y las etiquetas configurables en `docs/curricia.md`; verificar que los ejemplos distingan PEO, OA, competencia y RA.

## 3. Saberes y evaluación por competencias

- [ ] 3.1 Implementar la configuración opcional de Hacer, Conocer y Ser por programa; verificar que una dimensión desactivada no genere campos obligatorios.
- [ ] 3.2 Implementar la política de evaluación por competencias y su matriz versionable de criterios, evidencias, instrumentos y resultados; verificar que pueda estar desactivada.
- [ ] 3.3 Integrar saberes y evaluación con documentos de curso y RA; verificar que las relaciones conserven versiones y alcance institucional.
- [ ] 3.4 Añadir pruebas unitarias e integración para programas con las tres dimensiones, sin Ser y sin evaluación por competencias; verificar con `npm run test:unit` y `npm run test:integration`.

## 4. Autoría microcurricular

- [ ] 4.1 Modelar unidades o módulos, objetivos específicos, temas, materiales, actividades y evaluaciones con pertenencia a curso, programa e IES; verificar con `npx prisma validate`.
- [ ] 4.2 Implementar la matriz curso–semestre–créditos–competencias–RA; verificar que un curso pueda asociarse a varios RA y que los créditos permanezcan en el curso.
- [ ] 4.3 Implementar unidades con horas, enfoque didáctico y saberes/RA; verificar el cálculo de horas y el estado de cada unidad.
- [ ] 4.4 Implementar temas, materiales y actividades previas/durante/posteriores con participantes y relaciones; verificar códigos válidos y estados de diligenciamiento.
- [ ] 4.5 Implementar evaluaciones con mecanismo, criterios, evidencias, RA, actividades y saberes asociados; verificar evaluación formativa, sumativa y mecanismos configurables.
- [ ] 4.6 Implementar alertas de consistencia para duplicados, códigos inválidos, RA sin competencia, saberes incompletos y unidades sin horas; verificar una vista de validación equivalente a la plantilla.
- [ ] 4.7 Añadir pruebas unitarias, de integración e interfaz para el flujo microcurricular; verificar con `npm run test:unit`, `npm run test:integration` y `npm run test:interface`.

## 5. Documentación de mallas existentes

- [ ] 5.1 Crear el registro de malla existente con fuente, versión, responsable, fecha, notas y estado de validación; verificar creación sin cargar ni interpretar archivos.
- [ ] 5.2 Implementar la revisión de cursos, períodos, prerrequisitos y alineación con el marco curricular; verificar estados documentado, pendiente, no aplicable y validado.
- [ ] 5.3 Mostrar en la malla el avance documental sin alterar la estructura de períodos ni los cursos existentes; verificar aislamiento por programa y trazabilidad de cambios.
- [ ] 5.4 Documentar explícitamente que la importación automática con IA queda fuera de esta versión; verificar que no exista una acción de importación en la interfaz.

## 6. Experiencia de usuario CurricIA

- [ ] 6.1 Diseñar el recorrido progresivo Perfil, Competencias, Objetivos/OA, RA, Malla, Unidades y Evaluación siguiendo `ui-ux-pro-max`; verificar jerarquía visual, una acción primaria por vista y responsive 375/768/1024/1440.
- [ ] 6.2 Implementar table-grids, modales y paneles de relaciones con labels visibles, Heroicons, tooltips, targets de al menos 44 px y nombres accesibles; verificar con teclado y lector de pantalla manual.
- [ ] 6.3 Implementar estados de guardado, error, vacío, pendiente y publicación con `aria-live`, foco estable y confirmación de acciones destructivas; verificar ausencia de layout shift y soporte de `prefers-reduced-motion`.
- [ ] 6.4 Añadir pruebas de interfaz para el flujo curricular, dimensiones opcionales, unidades y documentación de malla; verificar con `npm run test:interface`.

## 7. Contexto para SyllabIA y verificación final

- [ ] 7.1 Ampliar `curricia-context.v1` con perfil, competencias, objetivos, OA, RA, saberes activos, unidades, actividades, evaluaciones, política de evaluación y estado documental de la malla; verificar respuesta versionada sin exponer tablas internas.
- [ ] 7.2 Verificar que el contrato excluya versiones obsoletas, archivadas o fuera de alcance; cubrir IES, facultad, programa y permisos en `npm run test:integration`.
- [ ] 7.3 Actualizar la documentación de integración CurricIA/SyllabIA y el modelo de autorización; verificar que los ejemplos no incluyan datos personales ni referencias entre tenants.
- [ ] 7.4 Ejecutar `npm run lint`, `npx tsc --noEmit`, `npm run build` y `openspec validate actualiza-curricia --strict`; corregir regresiones sin iniciar importación automática.

## Workflow follow-up

- Revisar la propuesta, especificaciones, diseño y tareas antes de implementar.
- Aplicar el cambio solo después de la aprobación explícita del plan.
- Ejecutar pruebas de aceptación con programas que usen nomenclaturas y dimensiones curriculares distintas.
- Archivar el cambio después de completar la implementación y la validación funcional, técnica y visual.

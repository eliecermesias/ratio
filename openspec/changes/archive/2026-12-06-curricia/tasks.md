# Tasks

## 1. Modelo y alcance curricular

- [x] 1.1 Definir en Prisma la malla por programa, períodos curriculares configurables, ubicaciones de cursos, créditos aplicables, tipos, posiciones y prerrequisitos; verificar con `npx prisma validate`.
- [x] 1.2 Definir documentos curriculares de curso, etiquetas institucionales, períodos académicos, versiones, estados, reemplazos y archivado; verificar relaciones e índices multi-IES.
- [x] 1.3 Crear migración PostgreSQL reversible que no modifique las tablas maestras de Configuración; verificar con `npx prisma migrate deploy` y un rollback de prueba.
- [x] 1.4 Implementar aislamiento por IES, pertenencia a programa y permisos para mallas y documentos; verificar solicitudes con contexto manipulado y programa no asociado.
- [x] 1.5 Documentar el contrato de separación entre Configuración, CurricIA, SyllabIA y GeneraIA; verificar que CurricIA no exponga mutaciones de catálogos maestros.

## 2. Malla curricular

- [x] 2.1 Implementar la lectura de cantidad, etiqueta y duración de períodos definida en la asociación del programa en Configuración y renderizar la grilla fija 1..N; verificar que los períodos configurados aparezcan aunque estén vacíos y que no se puedan eliminar desde CurricIA.
- [x] 2.2 Implementar la creación contextual de cursos desde doble clic en una columna, solicitando nombre, código, sigla opcional y créditos con el período preseleccionado; verificar que el curso quede asociado al programa y que el catálogo maestro no se modifique.
- [x] 2.3 Implementar validación de prerrequisitos, correquisitos, auto-relaciones y ciclos; verificar mensajes en español y rechazo transaccional de relaciones inválidas.
- [x] 2.4 Implementar borradores, versionamiento, aprobación, vigencia e historial de la malla; verificar que las versiones aprobadas conserven una instantánea de períodos, créditos y conectores.
- [x] 2.5 Crear consultas de resumen de malla para mostrar créditos por período, cursos sin documento vigente y cobertura de RA; verificar filtros por IES, programa y versión.

## 3. Canvas visual y accesibilidad

- [x] 3.1 Integrar un canvas de nodos y conectores, preferiblemente React Flow (`@xyflow/react`), y documentar la dependencia elegida; verificar zoom, paneo, ajuste a pantalla, minimapa y renderizado de períodos vacíos.
- [x] 3.2 Implementar arrastre de cursos entre períodos y reordenamiento; verificar actualización optimista, recuperación ante error y confirmación visible.
- [x] 3.3 Implementar doble clic sobre una columna para abrir la modal de creación de curso con nombre, código, sigla opcional y créditos; verificar que el curso se agregue al período seleccionado.
- [x] 3.4 Implementar creación y eliminación de flechas de prerrequisito; verificar prevención de ciclos y sincronización con el modelo persistido.
- [x] 3.5 Implementar alternativas de teclado y panel de propiedades para todas las operaciones del canvas; verificar navegación con teclado, foco visible, nombres accesibles y retorno del foco después de la modal.
- [x] 3.6 Implementar la modal de creación con labels visibles, `inputmode`, resumen de errores enfocable, `aria-live`, cierre explícito, confirmación y scroll-padding; verificar error, cancelación, éxito y foco sin desplazamiento inesperado.
- [x] 3.7 Aplicar `ui-ux-pro-max` al canvas y al responsive 375/768/1024/1440, incluyendo estilo minimalista Swiss alineado con tokens RATIO, Heroicons, targets táctiles, contraste AA, reduced motion, estados estables y ausencia de scroll horizontal esencial; verificar con pruebas de interfaz.
- [x] 3.8 Cargar el canvas con división dinámica y placeholder estable; verificar que el bundle inicial no incluya innecesariamente el editor y que no haya layout shift visible.
- [x] 3.9 Documentar decisiones visuales, controles, estados vacíos, foco, movimiento reducido y comportamiento responsive; verificar que la guía coincida con la implementación.
- [x] 3.10 Ajustar la densidad visual final de la malla: tarjetas compactas, espacio libre por período y acciones Heroicon con tooltip accesible.

## 4. Documentos curriculares de curso

- [x] 4.1 Implementar configuración de etiquetas institucionales para microcurrículo, programa analítico, plan de curso y plan de clase; verificar que todas usen el mismo tipo canónico.
- [x] 4.2 Implementar creación de uno o varios documentos por curso, programa, malla y período académico; verificar duplicidad permitida por período y aislamiento entre programas.
- [x] 4.3 Implementar editor progresivo de resultados, contenidos, actividades, evidencias, evaluación, recursos y bibliografía; verificar guardado de borrador, cancelación y recuperación.
- [x] 4.4 Implementar relaciones con competencias, OA, RA, cursos, evidencias y criterios ABET/marcos activos; verificar rechazo de referencias fuera del programa o de marcos inactivos.
- [x] 4.5 Implementar estados `Borrador`, `En revisión`, `Aprobado`, `Vigente`, `Obsoleto` y `Archivado`, con reemplazo explícito y trazabilidad; verificar transiciones, permisos y lectura histórica.
- [x] 4.6 Implementar listados activos, filtros por curso/período/estado, historial y vista de archivados; verificar que documentos obsoletos/archivados no sean editables ni aparezcan como vigentes.
- [x] 4.7 Documentar nomenclatura, flujo de autoría, reglas de reemplazo y estados; verificar ejemplos para dos IES con etiquetas distintas.
- [x] 4.8 Permitir adjuntos de curso en PDF, Word o Excel, con almacenamiento basado en código y visor de solo lectura.

## 5. Contrato para módulos consumidores

- [x] 5.1 Implementar contrato de lectura de contexto curricular para SyllabIA con IES, programa, malla vigente, período curricular, curso, créditos, prerrequisitos, RA y documento vigente; verificar respuesta mínima y versionada.
- [x] 5.2 Implementar autorización y auditoría del contrato; verificar rechazo de IES/programas no pertenecientes y ausencia de documentos archivados en contexto operativo.
- [x] 5.3 Publicar documentación de integración para SyllabIA y referencia de responsabilidades de GeneraIA sobre horarios y salones; verificar que no exponga tablas internas.

## 6. Verificación y aceptación

- [x] 6.1 Añadir pruebas unitarias de períodos, créditos, posiciones, prerrequisitos, ciclos, estados y reemplazos; verificar con `npm run test:unit`.
- [x] 6.2 Añadir pruebas de integración de aislamiento multi-IES, malla, documentos múltiples por curso/período y contrato consumidor; verificar con `npm run test:integration`.
- [x] 6.3 Añadir pruebas de interfaz del canvas, alternativas de teclado, responsive, estados vacíos y archivado; verificar con `npm run test:interface`.
- [x] 6.4 Ejecutar `npm run lint`, `npx tsc --noEmit`, `npm run build` y `openspec validate curricia --strict`; corregir regresiones.
- [x] 6.5 Ejecutar aceptación con dos IES, programas con nomenclaturas diferentes, una malla con saltos de períodos y varios documentos de curso; verificar trazabilidad y consumo autorizado por SyllabIA.

## Workflow follow-up

- Revisar la propuesta y las especificaciones antes de implementar.
- Aplicar el cambio únicamente después de la aprobación explícita del plan.
- Archivar el cambio después de completar la implementación y las pruebas de aceptación.

## Cierre y aprobación

- Estado: completado y archivado.
- Aprobación funcional y visual: confirmada por el usuario.
- Último ajuste aceptado: tarjetas compactas de la malla y acciones iconográficas accesibles.

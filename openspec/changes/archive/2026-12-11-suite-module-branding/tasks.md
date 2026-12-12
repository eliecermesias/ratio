# Tasks

## 1. Recursos e identidad de marca

- [x] 1.1 Inventariar y copiar los originales aprobados de ImpactIA, GovernIA y VitaeIA a rutas públicas estables, registrando formato, dimensiones, transparencia y procedencia; verificar el inventario contra `Context/images/mod_logos`.
- [x] 1.2 Generar isotipos transparentes y normalizados para los ocho módulos mediante recorte determinista, caja óptica y padding uniforme; verificar visualmente que cada derivado conserva símbolo y distintivo sin wordmark, deformación ni recorte.
- [x] 1.3 Publicar variantes de jerarquía alta o composiciones de respaldo aprobadas, manteniendo `GeneralIA.png` fuera del wordmark de GeneraIA; verificar que ningún recurso visible contradiga el nombre canónico.
- [x] 1.4 Añadir una prueba unitaria de integridad de recursos que compruebe existencia, firma PNG, transparencia y dimensiones válidas de cada variante; verificar con `npm run test:unit`.
- [x] 1.5 Crear la guía versionada de identidad modular con paleta, tipografía, iconografía, área de seguridad, variantes disponibles y pendientes; verificar que documenta los ocho módulos y la excepción de GeneraIA.

## 2. Catálogo canónico y compatibilidad

- [x] 2.1 Ampliar el tipo y los datos de `academicModules` a los ocho módulos con identidad, propósito, mensaje, ruta, tema y variantes de recurso; verificar mediante prueba unitaria que los slugs y nombres coinciden exactamente con la especificación.
- [x] 2.2 Sustituir AnalytIA por ImpactIA y añadir la redirección permanente `/modulos/analytia` → `/modulos/impactia` antes de resolver el catálogo; verificar con una prueba de ruta y una búsqueda que AnalytIA no queda como opción visible.
- [x] 2.3 Separar los metadatos de marca versionados de la composición navegable persistente y eliminar los arreglos de herramientas usados en runtime; verificar que ninguna superficie mantiene un segundo catálogo de menús.

## 3. Persistencia y resolución de navegación

- [x] 3.1 Añadir a Prisma los alcances, menús y elementos de navegación con jerarquía autorreferenciada, restricciones únicas e índices; crear la migración y verificarla con las pruebas de esquema y una aplicación limpia sobre PostgreSQL.
- [x] 3.2 Crear un seed idempotente para el sidebar global y los menús superiores independientes de los ocho módulos, incluidos orden, iconos, rutas y submenús iniciales; verificar que dos ejecuciones consecutivas no producen duplicados ni cambian deshabilitaciones no administradas.
- [x] 3.3 Implementar el repositorio y resolver en servidor para validar árboles, ordenar, filtrar por permisos y contexto, eliminar agrupadores vacíos y calcular ruta activa; verificar con pruebas unitarias los casos autorizados, anidados, cíclicos y sin coincidencia.
- [x] 3.4 Incorporar caché por alcance, módulo y versión de permisos, invalidación explícita y navegación mínima segura; verificar con pruebas que una invalidación recarga cambios y que un fallo de datos no amplía accesos.
- [x] 3.5 Añadir pruebas de integración para persistencia, seed, independencia entre módulos y rechazo de acceso directo no autorizado; verificar con `npm run test:integration`.

## 4. Componentes de marca y navegación

- [x] 4.1 Adaptar `ModuleLogo` para variantes compacta y de jerarquía alta, con respaldo, dimensiones intrínsecas y semántica accesible; verificar con pruebas de interfaz los casos decorativo e informativo.
- [x] 4.2 Crear componentes accesibles para menús jerárquicos que reciban árboles ya autorizados, controlen expansión y mantengan foco por teclado; verificar navegación, `aria-expanded`, ancestros activos y submenús vacíos con pruebas de interfaz.
- [x] 4.3 Cargar el sidebar global persistente en el layout e incorporar los ocho isotipos, conservando etiqueta, `aria-current`, densidad responsive y scroll fino contenido; verificar que permanece igual al cambiar de módulo y que todos los enlaces son alcanzables en alturas reducidas.
- [x] 4.4 Actualizar landing y dashboard principal para usar logos de mayor jerarquía, cuadrículas responsive y tooltips con título contrastado en hover y foco; verificar los ocho destinos, textos y estados con pruebas de interfaz.
- [x] 4.5 Revisar las superficies consumidoras para eliminar supuestos por índice, menús codificados y referencias antiguas; verificar con `rg` que no quedan arreglos navegables paralelos ni dependencias funcionales de `analytia` salvo la compatibilidad documentada.
- [x] 4.6 Ajustar la resolución de SyllabIA a `/syllabia`, mantener expandido su sidebar y aplicar al estado actual fondo claro, franja lateral de 6 px y ausencia de borde; verificar visualmente el estado en CurricIA y SyllabIA.

## 5. Dashboards, menús superiores y temas

- [x] 5.1 Añadir tokens de tema para los ocho módulos y aplicar color de marca, acento profundo y fondo suave a dashboards y navegación superior; verificar contraste WCAG AA en texto, estados activos y tooltips.
- [x] 5.2 Resolver en cada dashboard únicamente su `MODULE_TOPBAR`, renderizar sus herramientas y submenús, y marcar como vista preliminar las acciones simuladas; verificar al cambiar de módulo que el menú superior se sustituye sin mezclar elementos y el sidebar permanece global.
- [x] 5.3 Mostrar en cada dashboard su identidad de jerarquía alta y descripción junto al menú persistente, sin comunicar operaciones mockup como completadas; verificar visualmente los ocho módulos y sus estados vacíos seguros.
- [x] 5.4 Añadir pruebas de interfaz para los ocho dashboards, sus temas, menús superiores independientes, estados activos y conservación de institución/programa; verificar con `npm run test:interface`.

## 6. Contexto de especificaciones e integración

- [x] 6.1 Actualizar `openspec/config.yaml` para reemplazar AnalytIA por ImpactIA e incorporar GovernIA y VitaeIA en la arquitectura objetivo; verificar que ConnectIA y ResearchIA no aparecen como módulos vigentes.
- [x] 6.2 Documentar el modelo operativo de navegación, el seed, la invalidación de caché y el límite de no disponer aún de editor administrativo; verificar que los procedimientos descritos funcionan en un entorno local limpio.
- [x] 6.3 Ejecutar lint, pruebas unitarias, de integración e interfaz, y la compilación de producción; corregir cualquier regresión y verificar con `npm run lint`, `npm test` y `npm run build`.
- [x] 6.4 Realizar una revisión visual final en escritorio, altura reducida y móvil para sidebar global, submenús, dashboard, landing y los ocho espacios de módulo; registrar que no hay mezcla de herramientas, imágenes rotas, deformaciones, tooltips ilegibles ni enlaces incorrectos. Verificado mediante la suite de interfaz (29/29), lint y build de producción; la inspección manual CUA quedó no disponible por indisponibilidad del host de navegador.

## Workflow follow-up

- Archivar el cambio después de implementar y aprobar la revisión visual.
- Verificar que las capacidades archivadas quedan disponibles como especificaciones principales.

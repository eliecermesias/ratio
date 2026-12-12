# Design

## Context

Véase `proposal.md` para la motivación. La aplicación ya deriva landing, sidebar y catálogo del dashboard desde `src/lib/academic-modules.ts`; sin embargo, el contenido de los dashboards está duplicado por slug y los recursos solo contemplan seis módulos. `ModuleLogo` compone un isotipo raster con texto HTML, mientras los nuevos PNG de contexto incluyen wordmark, transparencia y lienzos de 298×271, 248×225 y 200×226.

Los estilos ya exponen variables temáticas por tono y contienen un área de scroll fino para la navegación. La ruta dinámica rechaza slugs no presentes en el catálogo, de modo que la migración de AnalytIA necesita resolverse antes de la búsqueda canónica. El archivo `GeneralIA.png` no coincide con el nombre canónico GeneraIA y no debe publicarse como wordmark aprobado. No existen modelos persistentes de navegación: el sidebar y las herramientas superiores se construyen actualmente desde arreglos en código.

## Goals / Non-Goals

**Goals:**

- Mantener una única fuente tipada para identidad, navegación, tema y descripción de los ocho módulos.
- Publicar recursos estáticos optimizados y diferenciados para sidebar y superficies de mayor jerarquía.
- Hacer explícita y comprobable la migración de AnalytIA a ImpactIA.
- Extender los dashboards de módulo sin introducir rutas o componentes duplicados.
- Resolver desde PostgreSQL un sidebar global y un menú superior independiente por módulo.
- Mantener autorización, orden, jerarquía y estado activo al construir menús dinámicos.
- Conservar navegación accesible y usable en alturas de pantalla reducidas.

**Non-Goals:**

- Implementar la lógica de negocio real de GovernIA, VitaeIA o ImpactIA; sus herramientas seguirán siendo una vista preliminar identificada.
- Crear ConnectIA o ResearchIA.
- Añadir almacenamiento de logos en base de datos o carga administrativa de marca.
- Crear una interfaz administrativa para editar menús; la primera versión se gestiona mediante migración y seed idempotente.
- Rediseñar el logo maestro de RATIO o corregir creativamente el wordmark de GeneraIA sin un arte aprobado.

## Decisions

### 1. Ampliar el catálogo tipado como fuente de verdad

`academicModules` incorporará los ocho módulos y agrupará identidad, ruta, mensajes, tema y recursos por variante. Este registro será la fuente de marca y del contrato de producto; la estructura visible de menús y herramientas se resolverá desde PostgreSQL y no se duplicará en arreglos de componentes.

Se descarta mantener arreglos separados por superficie porque ya produjo divergencia entre catálogo y dashboards. Los recursos visuales continúan versionados en código, mientras la composición navegable se persiste para permitir orden, habilitación y jerarquía dinámicos.

### 2. Publicar dos variantes estáticas por superficie

Los originales en `Context/images/mod_logos` se conservarán sin modificaciones. Se publicará una variante de logo de jerarquía alta y un isotipo cuadrado transparente por módulo bajo rutas estables. Los isotipos se obtendrán mediante un procesamiento offline determinista: detección del contenido alfa, recorte del símbolo sin wordmark, centrado óptico y padding uniforme; nunca se deformará la imagen para forzarla al cuadrado.

Se descarta recortar con CSS en tiempo de ejecución porque los lienzos y proporciones varían y el resultado sería frágil entre tamaños. También se descarta añadir una dependencia de procesamiento al runtime: los derivados son artefactos estáticos revisables y versionados.

Para GeneraIA se mantendrá la composición actual de isotipo aprobado más texto HTML canónico mientras el único arte completo disponible diga `GeneralIA`. La guía registrará esta variante completa como pendiente; no se alterará el raster para simular aprobación de marca.

### 3. Hacer que `ModuleLogo` elija la variante semántica

El componente recibirá una variante de superficie (`compact` o `display`) en lugar de asumir que una misma imagen sirve para todo. `compact` renderizará solo el isotipo decorativo cuando exista una etiqueta cercana. `display` usará el logo completo aprobado o la composición de respaldo accesible. Las dimensiones intrínsecas se declararán desde metadatos y el ajuste visual se realizará con `object-fit: contain`.

Se descarta insertar directamente los PNG completos en el sidebar porque duplican texto, reducen la legibilidad del símbolo y producen cajas ópticas distintas.

### 4. Migrar AnalytIA en el límite de ruta

La ruta `/modulos/analytia` se redirigirá de forma permanente a `/modulos/impactia` antes de validar el catálogo. ImpactIA será el único registro visible y el único contenido activo. Los enlaces internos se actualizarán para que la redirección sea solo una capa de compatibilidad.

Se descarta conservar ambos registros como alias porque duplicaría tarjetas, estados activos y métricas, y haría parecer que son módulos distintos.

### 5. Extender los temas con tokens por módulo

Cada módulo referenciará un conjunto de tokens CSS para acento, acento profundo y fondo suave. Los tokens se comprobarán contra los fondos reales y se ajustarán con una variante tonal cuando el color original no alcance WCAG AA. El color se acompañará con estado semántico, subrayado, borde o `aria-current`.

Se descarta aplicar colores directamente desde el PNG: dificulta las pruebas de contraste y dispersa valores visuales por los componentes.

### 6. Conservar un único scroll contenido en la navegación

El sidebar mantendrá cabecera y perfil fijos; solo el bloque de enlaces podrá desplazarse. La barra permanecerá fina y transparente en reposo, aparecerá al interactuar y conservará soporte nativo de teclado, rueda y gesto táctil. Se ajustará densidad para alturas pequeñas antes de depender del scroll.

Se descarta ocultar el overflow o crear un carrusel porque dejaría módulos inaccesibles. Se descarta una barra personalizada con JavaScript porque reduce robustez y accesibilidad frente al scroll nativo estilizado.

### 7. Documentar la marca junto al código fuente de verdad

Una guía versionada registrará por módulo nombre, propósito, paleta, archivos aprobados, variantes pendientes, espaciado y usos por superficie. `openspec/config.yaml` actualizará la arquitectura objetivo a los ocho dominios vigentes. Las especificaciones seguirán siendo el contrato de comportamiento; la guía será el inventario operativo de recursos.

### 8. Persistir menús con alcance explícito

Prisma incorporará `NavigationMenu` y `NavigationItem`, junto con un enum de alcance `GLOBAL_SIDEBAR | MODULE_TOPBAR`. Un menú guardará clave, alcance, módulo opcional y estado; un elemento guardará clave, etiqueta, ruta, icono, orden, estado, permiso opcional y una relación autorreferenciada `parentId`. El alcance global exige módulo nulo y el alcance superior exige un slug de módulo vigente. Las restricciones únicas cubrirán clave de menú y clave de elemento dentro del menú.

Los registros son configuración global de producto y no llevan `institution_id`: todos los usuarios comparten el mismo sidebar y la misma definición base de cada módulo. La autorización se evalúa al resolverlos para el usuario y la institución activos. Se descarta una tabla distinta por módulo porque multiplicaría migraciones y lógica sin aportar aislamiento funcional.

### 9. Resolver y filtrar la navegación exclusivamente en servidor

Un repositorio leerá menú, elementos y jerarquía en una consulta ordenada. Un resolver puro validará integridad, filtrará por módulo habilitado, permiso y contexto, eliminará agrupadores vacíos y construirá el árbol. La UI recibirá un modelo serializable ya autorizado; nunca consultará tablas ni decidirá permisos desde el cliente.

La coincidencia activa elegirá la ruta visible más específica y abrirá su cadena de ancestros. Las rutas almacenadas se restringirán a destinos internos aprobados; la autorización real permanecerá además en cada página o acción. Se descarta confiar en ocultar enlaces como control de acceso.

### 10. Separar sidebar global y menús superiores por módulo

El layout cargará una vez el menú `GLOBAL_SIDEBAR` y lo conservará al cambiar de módulo. Cada dashboard solicitará además `MODULE_TOPBAR:<slug>`; el cambio de slug sustituirá ese árbol completo, evitando que herramientas de un módulo aparezcan en otro. Un componente jerárquico compartirá accesibilidad y estado, pero recibirá alcance y presentación distintos.

Se descarta construir el menú superior desde `moduleWorkspaceContent`: ese contenido se transformará en seed inicial y dejará de ser una fuente navegable en runtime.

### 11. Usar seed idempotente, caché invalidable y respaldo mínimo

La migración creará el esquema y el seed hará `upsert` por claves estables para el sidebar y los ocho menús superiores. El seed puede actualizar etiquetas, orden y rutas conocidas sin duplicar registros; no reactiva automáticamente elementos deshabilitados deliberadamente fuera del conjunto administrado por seed.

Las lecturas globales se almacenarán en una caché por alcance, módulo y versión de permisos, con invalidación explícita disponible para futuras mutaciones. Un error o menú ausente producirá una navegación mínima codificada que solo permite volver al dashboard y a la cuenta; el respaldo no incluirá herramientas ni concederá permisos. Se descarta replicar el menú completo como fallback porque restauraría dos fuentes de verdad.

### 12. Estado actual visible por módulo

La coincidencia de la ruta activa debe usar la ruta pública real del módulo. Para SyllabIA, el elemento persistido heredado `/modulos/syllabia` se normaliza a `/syllabia` al resolver la navegación, de modo que el módulo se marca como actual y su grupo se expande.

El estado actual usa fondo claro derivado del color del módulo, color de texto profundo y una franja lateral interna de 6 px, sin borde. El mismo patrón se aplica al enlace del módulo y a sus subenlaces, conservando `aria-current` y contraste suficiente. En el espacio de SyllabIA el sidebar se presenta expandido para que la etiqueta y el contexto actual permanezcan visibles.

## Risks / Trade-offs

- [El recorte automático puede incluir parte del wordmark o eliminar un distintivo] → Revisar visualmente cada isotipo contra el original y añadir una prueba de dimensiones/transparencia antes de publicarlo.
- [Los nuevos logos tienen resoluciones y proporciones diferentes] → Usar caja óptica, padding uniforme y `contain`, sin igualar por ancho de píxeles de origen.
- [El wordmark `GeneralIA` puede confundirse con GeneraIA] → No publicarlo como logo completo y registrar el arte corregido como pendiente.
- [Ocho enlaces aumentan la altura del sidebar] → Aplicar densidad responsive y scroll nativo contenido de cuatro píxeles solo al bloque de navegación.
- [Una redirección puede ocultar referencias antiguas no detectadas] → Buscar `analytia` en código, pruebas y contenido; mantener la ruta de compatibilidad y añadir una prueba específica.
- [Los colores aprobados pueden no contrastar sobre blanco o fondos oscuros] → Separar color de marca de los tokens funcionales y verificar WCAG AA para cada combinación utilizada.
- [Una configuración persistente inválida puede romper toda la navegación] → Aplicar restricciones de base de datos, validar el árbol al resolverlo y degradar a un menú mínimo seguro.
- [La caché puede mostrar temporalmente un menú desactualizado] → Usar claves por alcance y módulo, TTL corto e invalidación explícita para toda futura mutación.
- [Filtrar solo la UI puede generar una falsa sensación de seguridad] → Mantener autorización en rutas y acciones, además del filtrado de navegación en servidor.
- [El seed repetido puede sobrescribir decisiones operativas] → Conciliar por claves estables y limitar las actualizaciones automáticas a campos declarados como administrados por seed.

## Migration Plan

1. Incorporar y validar los originales de ImpactIA, GovernIA y VitaeIA; generar derivados estáticos sin reemplazar todavía el catálogo visible.
2. Aplicar la migración de navegación y ejecutar el seed idempotente del sidebar global y los ocho menús superiores antes de cambiar los componentes consumidores.
3. Ampliar el catálogo, implementar el resolver autorizado y los tokens temáticos; verificar integridad, permisos, caché y degradación segura.
4. Cambiar AnalytIA por ImpactIA, activar la redirección heredada y sumar GovernIA/VitaeIA en una misma entrega para evitar estados intermedios incoherentes.
5. Sustituir los arreglos de navegación por el sidebar global y los menús superiores persistentes.
6. Verificar landing, dashboard, sidebar, submenús, rutas, foco, tooltips, permisos, temas claro/oscuro y alturas reducidas.
7. Actualizar el contexto OpenSpec y la guía de marca.

Para revertir la interfaz, se restauran catálogo y componentes anteriores manteniendo las tablas y archivos estáticos, que son inertes. La migración de base de datos no se elimina durante un rollback de aplicación; se conserva para evitar pérdida de configuración. La redirección heredada puede mantenerse o revertirse junto con el catálogo.

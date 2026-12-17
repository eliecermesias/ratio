# Comparación e importación ABET — USB Cali

## Alcance

Se revisaron los dos programas analíticos USB disponibles en el repositorio:

- `Context/documentos universidades/USB/ELECTIVA DE PROGRAMACIÓN/Programa Analitico - ELECTIVA DE PROGRAMACION - 2026B.docx`
- `Context/documentos universidades/USB/TÉCNICAS DE PROGRAMACIÓN AVANZ/Programa Analitico - TECNICAS DE PROGRAMACION AVANZADA - 2026B.docx`

Ambos documentos contienen la sección **4. Competencias (C) y Resultados de Aprendizaje (RA)**, la nota `Competencia = Student Outcome (SO)` y la definición de los niveles `Introduce (I)`, `Refuerza (R)` y `Afianza (A)`.

También se normalizó la sección **3.1 Objetivos educacionales de los programas (PEO)**. Cada programa conserva sus tres filas en el orden del documento: `PEO Id`, `PEO Alcance` y `PEO`, con un descriptor visible de alcance separado del alcance técnico. Cada PEO conserva ahora dos campos de contenido independientes: español e inglés.

## Fuente ABET usada

- Marco: `ABET`.
- Comisión: `EAC`.
- Versión: `2026-2027 EAC`.
- Publicación: [2026–2027 Criteria for Accrediting Engineering Programs](https://www.abet.org/wp-content/uploads/2025/12/2026-2027_EAC_Criteria.pdf).
- Criterio comparado: Criterion 3, Student Outcomes 1–7.

## Resultado de la comparación

La correspondencia USB ↔ ABET es 1:1 en los siete resultados:

| USB | ABET | Resultado de la comparación |
| --- | --- | --- |
| C1 | SO1 | Coincide en identificar, formular y resolver problemas complejos de ingeniería aplicando ingeniería, ciencias y matemáticas. |
| C2 | SO2 | Coincide en diseño de soluciones, necesidades específicas y factores de salud pública, seguridad, bienestar, globales, culturales, sociales, ambientales y económicos. |
| C3 | SO3 | Coincide en comunicación efectiva con diversas audiencias. |
| C4 | SO4 | Coincide en responsabilidades éticas/profesionales y juicios informados considerando impactos globales, económicos, ambientales y sociales. |
| C5 | SO5 | Coincide en trabajo efectivo en equipo, liderazgo, colaboración, metas, planeación y cumplimiento. |
| C6 | SO6 | Coincide en experimentación, análisis e interpretación de datos y conclusiones mediante juicio de ingeniería. |
| C7 | SO7 | Coincide en adquirir y aplicar nuevo conocimiento usando estrategias de aprendizaje apropiadas. |

La diferencia es de idioma y forma de redacción: ABET queda almacenado con el texto oficial en inglés como marco externo; la redacción en español de USB queda almacenada como competencia programática local. No se sobreescribe una fuente con la otra.

## Contenido USB importado

Para cada uno de estos programas USB se importaron las referencias del documento:

- Ingeniería Biomédica (`30052`)
- Ingeniería Multimedia (`30073`)
- Ingeniería Industrial (`30049`)
- Ingeniería Agroindustrial (`30079`)
- Ingeniería Electrónica (`30048`)
- Ingeniería de Sistemas (`30115`)

Por programa se cargaron:

- 3 objetivos educacionales `PEO1`–`PEO3`, asociados al programa y con alcance visible `Profesional integral`, `Liderazgo` y `Profesional Competente`, en español e inglés.
- 7 criterios ABET `SO1`–`SO7`, como `FRAMEWORK_CRITERION`, bloqueados e inmutables.
- 7 competencias USB `C1`–`C7`, como `COMPETENCY`, editables dentro del alcance programático.
- 20 resultados de aprendizaje USB, como `RA`, editables dentro del alcance programático.
- Relaciones `C → RA` y `SO → RA`, conservando la trazabilidad de la comparación.

Los resultados de aprendizaje se conservaron como desagregaciones propias de USB; no se presentaron como texto oficial de ABET. Los niveles I/R/A asociados a un curso no se fijaron globalmente durante esta carga, porque dependen del syllabus y deben ser diligenciados o ajustados por el responsable autorizado en SyllabIA.

## Regla de edición en SyllabIA

La modal **“Competencias, CA, RA y relación I/R/A”** es editable dentro del alcance autorizado del curso:

- se pueden crear, cambiar y eliminar relaciones Competencia/RA;
- se puede cambiar el nivel I/R/A del curso para cada RA;
- se pueden utilizar las competencias y RA USB importados para construir el syllabus;
- los criterios ABET, su código, texto, origen, versión y fuente permanecen en solo lectura;
- cualquier intento de modificar directamente la fuente ABET se rechaza en servidor y queda auditado.

La importación es idempotente para `ABET + 2026-2027 EAC` y no crea copias por ejecución.

En total, la carga deja 18 PEO, 42 competencias, 120 resultados de aprendizaje y 42 criterios ABET para los seis programas USB. Si un programa no tiene PEO, SyllabIA no muestra la sección PEO en el documento.

## Nota de gobierno académico

La carga fue ejecutada en la base de desarrollo a partir de una solicitud explícita de sincronización. Antes de promoverla a producción, la USB debe registrar la aprobación formal del ciclo y de la comisión ABET aplicable, junto con su evidencia institucional. Si un programa debe usar Computing u otra comisión, se debe cargar un manifiesto separado; no se debe reutilizar automáticamente el EAC.

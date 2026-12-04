# Guía de identidad modular de RATIO

## Familia vigente

| Módulo | Color | Función visual | Logo completo | Isotipo |
| --- | --- | --- | --- | --- |
| CurricIA | Azul `#0868f7` | Libro y estructura curricular | Aprobado | Aprobado |
| SyllabIA | Verde `#13ae69` | Documento académico | Aprobado | Aprobado |
| PlaneaIA | Violeta `#7829e9` | Planeación y calendario | Aprobado | Aprobado |
| GeneraIA | Naranja `#f18712` | Destellos de generación | Pendiente: el original dice `GeneralIA` | Aprobado |
| EvalIA | Rojo `#e83240` | Evaluación y verificación | Aprobado | Aprobado |
| ImpactIA | Turquesa `#08aab7` | Analítica e indicadores | Aprobado | Aprobado |
| GovernIA | Azul profundo `#1768c4` | Escudo y gobernanza | Aprobado | Aprobado |
| VitaeIA | Verde azulado `#079b83` | Trayectoria académica | Aprobado | Aprobado |

## Uso por superficie

- Sidebar: isotipo compacto de 256×256, sin texto incrustado, acompañado por el nombre como texto real.
- Dashboard y encabezado de módulo: logo completo aprobado. GeneraIA usa temporalmente el isotipo más texto HTML canónico.
- El contenido siempre usa `object-fit: contain`; no se estira, recolorea ni recorta.
- Área de seguridad mínima: 12,5 % de la caja del isotipo; el generador aplica 24 px alrededor de un símbolo de hasta 208 px.
- Sobre fondos claros u oscuros se usa la misma variante transparente y un contenedor con contraste; las versiones monocromáticas quedan pendientes de arte aprobado.
- Tipografía de la interfaz: la definida globalmente por RATIO; los nombres terminan en `IA` con énfasis cuando se componen como texto.

## Procedencia y generación

Los originales permanecen en `Context/images/mod_logos`. `scripts/generate-module-assets.mjs` detecta el espacio alfa entre símbolo y wordmark, recorta únicamente el símbolo y lo centra sin deformación. El inventario generado vive en `public/images/module-logos/inventory.json`.

No se publica `GeneralIA.png` como wordmark: el módulo canónico se llama GeneraIA. Hasta recibir el arte corregido, su presentación de mayor jerarquía se compone con el isotipo aprobado y texto accesible.

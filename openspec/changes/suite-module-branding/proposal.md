# Proposal

## Why

RATIO incorporó una identidad visual y funcional ampliada que aún no está representada en su catálogo de módulos ni en la navegación: ImpactIA sustituye a AnalytIA y se suman GovernIA y VitaeIA. El complemento del 3 de diciembre de 2026 y los nuevos logos deben convertirse en una fuente de verdad verificable para que menú, dashboard y espacios de trabajo presenten los mismos ocho módulos con una marca coherente.

## What Changes

- Establecer el catálogo canónico de ocho módulos: CurricIA, SyllabIA, PlaneaIA, GeneraIA, EvalIA, ImpactIA, GovernIA y VitaeIA, con nombre, propósito, descripción amigable, ruta y color de marca.
- **BREAKING**: retirar AnalytIA del catálogo visible y de las rutas de navegación en favor de ImpactIA; cualquier enlace legado deberá redirigir de forma segura a ImpactIA.
- Incorporar GovernIA e VitaeIA como accesos navegables del menú, el dashboard principal y sus respectivos dashboards de módulo.
- Definir un sistema de identidad modular que conserve la geometría común de RATIO, normalice logos con lienzos de tamaños diferentes y use variantes compactas sin texto en el sidebar.
- Mantener logos completos para superficies de mayor jerarquía y aplicar colores de marca a los estados activos, dashboards y herramientas de cada módulo sin perder contraste ni accesibilidad.
- Cargar desde PostgreSQL un sidebar global compartido por toda la aplicación y menús superiores independientes para cada módulo, con elementos y submenús ordenables, habilitables y filtrables por autorización.
- Sembrar la navegación inicial de los ocho módulos y sus herramientas, dejando la administración visual de estos registros fuera de este cambio.
- Documentar el alcance funcional de GovernIA, VitaeIA e ImpactIA y actualizar el contexto arquitectónico objetivo de RATIO.
- Dejar ConnectIA y ResearchIA como posibilidades futuras, fuera del alcance de este cambio.

## Capabilities

### New Capabilities

- `suite-module-catalog`: Define el catálogo canónico de módulos, sus propósitos, rutas y presentación coherente en menú, dashboard y espacios de trabajo.
- `module-brand-system`: Define la gestión, validación, variantes y uso accesible de la identidad visual de cada módulo en las distintas superficies de la aplicación.
- `dynamic-navigation`: Define la persistencia, resolución autorizada y presentación jerárquica del sidebar global y de los menús superiores independientes de cada módulo.

### Modified Capabilities

Ninguna. La capacidad existente `institution-management` no cambia sus requisitos funcionales.

## Impact

- Metadatos compartidos de módulos y contexto OpenSpec del proyecto.
- Esquema Prisma, migración y datos semilla para módulos, menús y elementos jerárquicos de navegación.
- Resolución de navegación en servidor, filtrado por autorización y estrategia de caché invalidable.
- Navegación lateral, dashboard principal, landing y dashboards dinámicos de módulo.
- Recursos gráficos de `Context/images/mod_logos` y variantes públicas compactas para navegación.
- Estilos temáticos, estados activos, tooltips y comportamiento responsive del menú.
- Compatibilidad de enlaces existentes que apunten a AnalytIA.

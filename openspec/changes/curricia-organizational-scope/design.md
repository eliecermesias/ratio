# Design

## Context

La autorización ya trabaja con responsabilidades y tipos de alcance, pero la entidad de programa no tenía una relación de facultad y CurricIA trataba a `DECANO` como alcance institucional. La solución debe conservar el tenant activo y reutilizar la autorización existente para todas las acciones de malla.

## Goals / Non-Goals

**Goals:**

- Modelar facultades por IES y asociarlas opcionalmente a programas.
- Resolver el catálogo visible de CurricIA combinando asociaciones personales con perfiles y responsabilidades acotados.
- Validar los alcances `FACULTY` y `PROGRAM` tanto en lectura como en acciones de servidor.
- Habilitar la selección de facultad/programa al asignar perfiles.

**Non-Goals:**

- No crear una jerarquía institucional entre IES distintas.
- No convertir la facultad en un nuevo perfil ni duplicar responsabilidades.
- No reemplazar la administración completa del catálogo académico; la clasificación de facultades queda como una capacidad administrativa independiente.

## Decisions

- **Facultad como entidad propia:** permite nombres y códigos estables por IES y evita usar campos CINE como sustituto de una unidad organizacional.
- **Relación opcional programa-facultad:** permite migrar el catálogo existente sin bloquear programas aún no clasificados.
- **Alcance resuelto antes de cargar la malla:** CurricIA filtra el selector y las acciones vuelven a validar el programa en servidor; el filtro de interfaz nunca es la frontera de seguridad.
- **Rector/vicerrector institucionales, decano/director acotados:** refleja la filosofía de perfiles globales con responsabilidades contextualizadas y evita elevar privilegios por el nombre del perfil.

## Risks / Trade-offs

- [Programas existentes sin facultad] → No aparecen para alcances de decano hasta clasificarlos; se conserva acceso por asociación directa o alcance institucional válido.
- [Selector de alcance permite opciones heterogéneas] → La validación de servidor rechaza un `scopeId` que no corresponda al `scopeType` o a la IES.
- [Cambios de facultad] → Se conservan las asignaciones históricas, mientras que las consultas futuras usan la relación vigente del programa.

## Migration Plan

1. Crear `academic_faculties` y la columna nullable de facultad en programas.
2. Generar Prisma Client y aplicar la migración.
3. Clasificar facultades y programas de cada IES antes de asignar alcances de decano.
4. Verificar autorización, CurricIA e integración.

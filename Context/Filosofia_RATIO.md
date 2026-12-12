# Filosofía general de RATIO

## Propósito

RATIO es una plataforma de inteligencia académica para que una institución diseñe su currículo una vez, lo gobierne con trazabilidad y lo reutilice de forma coherente en la planeación, la enseñanza, la evaluación y el análisis.

RATIO no reemplaza la responsabilidad académica humana. Organiza conocimiento institucional, reduce duplicidad y usa IA como asistencia controlada para producir mejores decisiones y materiales verificables.

## Principios

### Una fuente oficial, muchos usos

El currículo aprobado se conserva en un origen institucional y versionado. Los módulos posteriores consumen contratos definidos, no copias desconectadas ni documentos improvisados.

### Contexto antes que automatización

Toda acción se interpreta dentro de una IES, facultad, programa, curso, período y rol. La IA recibe únicamente el contexto mínimo necesario y autorizado para la tarea.

### La IA asiste; la institución decide

Una salida generada es un borrador o insumo editable. El docente o responsable académico revisa, corrige, aprueba y publica. Ningún resultado generado por IA se convierte automáticamente en norma curricular o documento vigente.

### Trazabilidad por defecto

Las versiones, responsables, transiciones, fuentes, permisos y decisiones importantes deben conservar evidencia suficiente para revisión académica, auditoría y acreditación.

### Seguridad como propiedad del dominio

La membresía no equivale a permiso. La autorización se resuelve en servidor y con alcance explícito. Ocultar una opción en la interfaz nunca es la única protección.

### Adaptabilidad institucional

RATIO soporta varias IES y sus diferentes nomenclaturas, flujos y formatos sin romper el modelo canónico. La etiqueta institucional puede variar; el significado y el contrato del sistema deben permanecer claros.

### Modularidad con límites claros

- **Configuración:** contexto, catálogos, parámetros y conexiones.
- **CurricIA:** estructura curricular y documentos fuente.
- **SyllabIA:** interpretación y planeación del curso a partir del contexto curricular vigente.
- **PlaneaIA:** desarrollo temporal, sesiones y programación.
- **GeneraIA:** creación asistida de objetos de aprendizaje.
- **EvalIA:** evaluación, evidencias y seguimiento.
- **GovernIA/ImpactIA:** gobierno, calidad e indicadores.

Un módulo puede consumir contratos de otro, pero no debe modificar sus datos fuente sin una operación explícitamente autorizada por el módulo propietario.

## Flujo conceptual

```text
IES y configuración
        ↓
Currículo oficial y versionado
        ↓
SyllabIA: interpretación y plan de curso
        ↓
PlaneaIA: sesiones y actividades
        ↓
GeneraIA / EvalIA: recursos y evidencias
        ↓
Gobierno e indicadores de calidad
```

## Criterios para nuevas funcionalidades

Antes de agregar una capacidad, debe quedar claro:

1. qué módulo es dueño del dato;
2. cuál es el contrato de entrada y salida;
3. qué rol y alcance pueden ejecutarla;
4. qué versión y auditoría produce;
5. qué información puede recibir una IA;
6. cómo se revisa, corrige o revierte el resultado.

La experiencia debe ser comprensible, accesible y coherente; la eficiencia nunca justifica perder trazabilidad, privacidad o control académico.


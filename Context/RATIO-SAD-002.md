# RATIO-SAD-002
# Modelo de Contexto Institucional y Responsabilidades Académicas

## Proyecto

RATIO - Academic Intelligence Platform

## Código

RATIO-SAD-002

## Versión

1.0

## Estado

Propuesta Arquitectónica

---

# 1. Introducción

## 1.1 Propósito

Definir el modelo de acceso, operación y navegación de RATIO basado en:

- Personas
- Instituciones
- Responsabilidades
- Espacios de trabajo

eliminando la dependencia exclusiva de esquemas tradicionales basados únicamente en roles y permisos.

---

## 1.2 Motivación

Los sistemas tradicionales suelen implementar seguridad mediante:

```text
Usuario
    ↓
Rol
    ↓
Permisos
```

Sin embargo, este enfoque no representa adecuadamente la realidad organizacional de las Instituciones de Educación Superior.

En las universidades, una misma persona puede desempeñar diferentes responsabilidades en una o varias instituciones simultáneamente.

Ejemplos:

```text
Universidad ICESI
    Director de Programa

Universidad Javeriana
    Docente Hora Cátedra
```

o

```text
Universidad A
    Docente

Universidad B
    Docente

Universidad C
    Investigador
```

Por esta razón, RATIO adopta un modelo basado en responsabilidades académicas.

---

# 2. Principios del Modelo

---

## Principio 1

### La persona es única

Cada individuo existe una sola vez dentro de la plataforma.

```text
Persona
```

Ejemplo:

```text
Eliecer Mesias López
```

independientemente de cuántas instituciones utilice.

---

## Principio 2

### Las responsabilidades pertenecen a una institución

Las responsabilidades no pertenecen a la persona.

Las responsabilidades pertenecen a una relación:

```text
Persona
+
Institución
```

---

## Principio 3

### El contexto institucional es obligatorio

Toda operación dentro de la plataforma requiere una institución activa.

No existen operaciones sin contexto institucional.

---

## Principio 4

### El aislamiento institucional es absoluto

Ningún usuario podrá acceder a la información de una institución diferente a aquella para la cual fue autorizado.

---

# 3. Componentes del Modelo

---

## Persona

Representa la identidad única del individuo.

```python
Person
```

Ejemplos:

```text
Docente

Decano

Director

Rector

Investigador
```

---

## Institución

Representa una organización que utiliza la plataforma.

```python
Institution
```

Ejemplos:

```text
Universidad ICESI

Universidad Javeriana

Universidad del Valle

Universidad San Buenaventura
```

---

## Vinculación

Relaciona una persona con una institución.

```python
PersonInstitution
```

Campos:

```text
persona

institución

estado

fecha_inicio

fecha_fin
```

---

## Responsabilidad

Representa una función académica o administrativa dentro de una institución.

```python
Responsibility
```

Ejemplos:

```text
Docente

Director de Programa

Decano

Vicerrector Académico

Rector

Coordinador Curricular

Investigador
```

---

## Asignación de Responsabilidad

Relaciona una persona con una responsabilidad dentro de una institución.

```python
ResponsibilityAssignment
```

Campos:

```text
persona

institución

responsabilidad

vigencia

estado
```

---

# 4. Relación Fundamental

```text
Persona
      ↓
Institución
      ↓
Responsabilidad
      ↓
Espacio de Trabajo
      ↓
Herramientas
```

---

# 5. Contexto de Operación

---

## Contexto Activo

Toda sesión debe operar bajo:

```text
Persona

Institución

Responsabilidad
```

Ejemplo:

```text
Persona:
Eliecer López

Institución:
Universidad ICESI

Responsabilidad:
Director de Programa
```

---

# 6. Flujo de Inicio de Sesión

---

## Paso 1

Autenticación.

```text
Login
```

---

## Paso 2

Identificación de instituciones asociadas.

Ejemplo:

```text
ICESI

Javeriana

USB
```

---

## Paso 3

Selección de institución.

```text
Seleccione Institución

○ ICESI

○ Javeriana

○ USB
```

---

## Paso 4

Selección de responsabilidad.

```text
Seleccione modo de trabajo

○ Director de Programa

○ Docente
```

---

## Paso 5

Creación del contexto activo.

```text
ICESI
+
Director Programa
```

---

# 7. Multi Institución

---

## Regla General

Una persona puede pertenecer a múltiples instituciones.

Ejemplo:

```text
Eliecer
│
├── ICESI
│       ├── Director Programa
│       └── Docente
│
├── Javeriana
│       └── Docente
│
└── USB
        └── Docente
```

---

## Restricción

La plataforma nunca permitirá visualizar simultáneamente varias instituciones.

Siempre existirá una institución activa.

---

# 8. Aislamiento Institucional

---

## Regla Principal

Los datos pertenecen a una institución.

Toda entidad académica deberá incluir:

```python
institution_id
```

---

## Restricción

Usuarios de una institución no podrán acceder a:

```text
Programas

Cursos

Indicadores

Evaluaciones

Documentos

Resultados
```

de otra institución.

---

# 9. Excepción Docente

El docente puede pertenecer a múltiples instituciones.

Ejemplo:

```text
ICESI
Docente

Javeriana
Docente

USB
Docente
```

Sin embargo:

- Cada contexto permanece aislado.
- No existe intercambio automático entre instituciones.
- No existe visualización cruzada.

---

# 10. Espacios de Trabajo

La interfaz de RATIO se organizará por responsabilidades y no por módulos.

---

## Espacio Docente

Objetivo:

```text
Diseñar

Planear

Enseñar

Evaluar
```

Herramientas:

```text
SyllabIA

PlaneaIA

GeneraIA

EvalIA

VitaeIA
```

---

## Espacio Director de Programa

Objetivo:

```text
Gestionar programas académicos
```

Herramientas:

```text
CurricIA

ImpactIA

GovernIA

VitaeIA
```

---

## Espacio Decano

Objetivo:

```text
Gestionar facultades
```

Herramientas:

```text
FacultyIA

ImpactIA

GovernIA

VitaeIA
```

---

## Espacio Vicerrectoría Académica

Objetivo:

```text
Gestionar la estrategia académica institucional
```

Herramientas:

```text
StrategicIA

ImpactIA

GovernIA

ComplianceIA
```

---

## Espacio Rectoría

Objetivo:

```text
Gobierno y dirección institucional
```

Herramientas:

```text
StrategicIA

ImpactIA

GovernIA

ComplianceIA
```

---

# 11. Filosofía de Navegación

---

## Diseño Tradicional

```text
Módulos

CurricIA

SyllabIA

PlaneaIA

EvalIA
```

---

## Diseño Adoptado por RATIO

```text
Mi Docencia

Mi Programa

Mi Facultad

Mi Institución
```

El usuario trabaja según sus responsabilidades y no según la estructura técnica del sistema.

---

# 12. Beneficios del Modelo

---

## Beneficio Organizacional

Representa fielmente la estructura de las universidades.

---

## Beneficio de Seguridad

Aislamiento institucional natural.

---

## Beneficio de Experiencia de Usuario

La plataforma habla el lenguaje académico.

---

## Beneficio de Escalabilidad

Permite incorporar nuevas responsabilidades sin afectar la arquitectura.

---

## Beneficio Estratégico

Convierte a RATIO en una plataforma centrada en procesos y responsabilidades académicas en lugar de funcionalidades aisladas.

---

# 13. Decisiones Arquitectónicas

## DA-001

La unidad principal del sistema es la Persona.

---

## DA-002

Toda operación requiere un contexto institucional activo.

---

## DA-003

Las responsabilidades son asignadas por institución.

---

## DA-004

Una persona puede tener múltiples responsabilidades en una misma institución.

---

## DA-005

Una persona puede pertenecer a múltiples instituciones autorizadas.

---

## DA-006

Los datos institucionales permanecen completamente aislados.

---

## DA-007

La navegación de RATIO se organizará por espacios de trabajo y responsabilidades, no por módulos técnicos.

---

# 14. Conclusión

RATIO adopta un modelo centrado en responsabilidades académicas que refleja con mayor precisión la realidad organizacional de las instituciones de educación superior. Este enfoque permite construir una plataforma multiuniversidad segura, escalable y alineada con los procesos académicos, administrativos y estratégicos de las universidades, garantizando aislamiento institucional, flexibilidad operativa y una experiencia de usuario basada en el contexto real de trabajo de cada actor académico.
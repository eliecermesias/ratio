# Contexto General del Sistema Académico Multi-IES

## 1. Propósito del Sistema
El sistema tiene como objetivo gestionar de manera integral el diseño curricular, la planeación de sesiones de clase, la generación de materiales educativos asistida por Inteligencia Artificial (IA), el registro de calificaciones y la medición del cumplimiento académico para múltiples Instituciones de Educación Superior (IES). 

El diseño funcional del sistema responde a los lineamientos de calidad del Ministerio de Educación Nacional (MEN) de Colombia (como el enfoque basado en Resultados de Aprendizaje), manteniendo la flexibilidad necesaria para adaptarse a la identidad, estructura y nomenclatura propia de cada institución educativa.

---

## 2. Alcance Institucional y Adaptabilidad (Multi-IES)
El sistema está concebido para operar simultáneamente en distintas instituciones educativas, reconociendo que, aunque comparten exigencias normativas del MEN, cada IES utiliza terminologías y formatos propios:

* **Gestión Multi-Institución:** Administración independiente de universidades o instituciones tecnológicas (por ejemplo, Universidad de San Buenaventura - USB, Universidad Santiago de Cali - USC, entre otras).
* **Diccionario de Nomenclatura Institucional:** Capacidad de parametrizar los nombres de los documentos y componentes según la IES:
  * *Ejemplo USB:* Documento denominado **Programa Analítico**.
  * *Ejemplo USC:* Documento denominado **Plan de Curso**.
  * Variaciones en etiquetas de unidades, cortes, competencias, resultados de aprendizaje y roles de aprobación.
* **Estructura Organizacional:** Jerarquía completa compuesta por:
  * Institución de Educación Superior (IES).
  * Facultades.
  * Programas Académicos (carreras de nivel técnico, tecnológico, profesional/pregrado y posgrado), con su respectivo código SNIES, modalidad y nivel de formación.
  * Cursos o asignaturas asociadas a uno o varios programas.
* **Flujo de Gobernanza y Aprobación:** Control de versiones y estados del documento curricular (Borrador, En revisión, Aprobado, Vigente), registrando responsables y fechas de elaboración, revisión y aprobación institucional.

---

## 3. Componentes Curriculares y Alineación MEN
Para cada curso dentro de un programa académico, el sistema estructura los elementos exigidos por los estándares de calidad educativa:

### 3.1. Caracterización del Curso
* Identificación general: Nombre del curso, código institucional, carácter (obligatorio o electivo), prerrequisitos y correquisitos.
* Condiciones académicas: Número de créditos académicos, modalidad (teórico, práctico, teórico-práctico), si es habilitable (con nota mínima) y homologable.
* Distribución horaria: Intensidad horaria con acompañamiento docente (trabajo presencial) e intensidad horaria de trabajo independiente del estudiante, validando su correspondencia con el número de créditos.
* Descripción y justificación del curso dentro del plan de estudios.

### 3.2. Competencias y Resultados de Aprendizaje (RA)
* **Objetivos Educacionales del Programa (PEO):** Posibilidad de vincular el curso con los objetivos macro de cada programa académico cuando la institución lo requiera.
* **Competencias:** Soporte tanto para competencias generales/transversales de la institución (ej. lectura crítica, razonamiento cuantitativo) como para competencias específicas del curso o *Student Outcomes*.
* **Resultados de Aprendizaje (RA):** Definición detallada de los RA asociados a cada competencia, incluyendo su **nivel de aporte o relación** con el curso (ej. *Introduce*, *Refuerza*, *Afianza*).
* **Objetivos del Curso:** Objetivo general y objetivos específicos mapeados explícitamente con las competencias y los Resultados de Aprendizaje.

### 3.3. Contenidos, Metodología, Recursos y Espacios
* **Estructura de Contenidos:** Organización modular por unidades, secciones o semanas, desglosadas en temas y subtemas.
* **Actividades de Enseñanza-Aprendizaje:** Diferenciación entre las estrategias pedagógicas desarrolladas por el docente (trabajo presencial) y las actividades realizadas por el estudiante (trabajo independiente).
* **Estrategias y Criterios de Evaluación:** Definición de momentos o cortes evaluativos (con sus respectivos porcentajes), instrumentos de evaluación, evidencias esperadas y criterios/rúbricas de valoración vinculados directamente a los RA.
* **Recursos y Espacios de Aprendizaje:**
  * Recursos bibliográficos (texto guía, bibliografía básica y complementaria, recursos digitales y en línea).
  * Recursos didácticos y tecnológicos (guías, plataformas virtuales como Moodle, software especializado, equipos).
  * Espacios físicos o locativos requeridos (salón de clase, sala de cómputo, laboratorio especializado, biblioteca, entornos virtuales).
* **Lineamientos de Uso de IA:** Definición explícita del alcance y uso ético de herramientas de IA permitido o promovido dentro del desarrollo del curso.

---

## 4. Planeación de Sesiones de Clase e Integración con IA

### 4.1. Planeador de Sesiones
El sistema permite desglosar el Programa Analítico o Plan de Curso en una agenda detallada sesión por sesión (o semana a semana), especificando:
* Número de sesión y fecha programada.
* Unidad, tema y subtemas a abordar.
* Resultados de Aprendizaje y objetivos específicos trabajados en la sesión.
* Horas presenciales y horas de trabajo independiente asignadas.
* Actividades de enseñanza del docente y actividades de aprendizaje del estudiante.
* Espacio físico y recursos necesarios para la clase.

### 4.2. Generación de Objetos de Aprendizaje (OA) con IA
El sistema se conecta con motores de Inteligencia Artificial para asistir al docente en la creación de material pedagógico adaptado al contexto exacto de cada sesión:
* **Contexto Pedagógico Enriquecido:** La IA recibe automáticamente la información de la IES, el programa, el nivel de formación, el tema de la sesión, el RA asociado, la estrategia didáctica, el espacio disponible y la bibliografía del curso.
* **Tipos de Material Generable:** Guías de laboratorio o taller, estudios de caso, retos prácticos, cuestionarios o bancos de preguntas, rúbricas de evaluación y esquemas de apoyo para la clase.
* **Control Docente:** El material generado funciona como un insumo editable que el docente puede revisar, ajustar, versionar y aprobar antes de compartirlo con los estudiantes.

---

## 5. Evaluación, Calificaciones y Medición de Cumplimiento

### 5.1. Registro de Calificaciones
* Gestión de grupos o cohortes por periodo académico y registro de estudiantes matriculados.
* Captura de calificaciones alineadas con la estructura de cortes, instrumentos y criterios definidos en el Plan de Curso / Programa Analítico.
* Vinculación de las evaluaciones con los Resultados de Aprendizaje para determinar no solo una nota numérica global, sino el nivel de logro alcanzado por cada estudiante en cada RA.

### 5.2. Medición de Cumplimiento del Programa
El sistema ofrece indicadores claros para el seguimiento docente y el aseguramiento de la calidad académica:
* **Cumplimiento de Ejecución Temporal:** Porcentaje de sesiones planeadas que han sido efectivamente ejecutadas en el periodo.
* **Cobertura Curricular:** Porcentaje de temas, unidades y Resultados de Aprendizaje abordados frente a lo programado inicialmente.
* **Cumplimiento de Evaluación y Logro de RA:** Grado de avance en la aplicación de las estrategias evaluativas y promedio de logro de los Resultados de Aprendizaje por curso, programa e institución.

---

## 6. Visión de Escalabilidad Funcional
El sistema se concibe como una plataforma evolutiva que, a partir de su núcleo curricular y de planeación, podrá incorporar progresivamente nuevas capacidades académicas y analíticas, tales como:
* Exportación automática de documentos oficiales con la identidad visual y formato exacto de cada universidad.
* Bancos institucionales compartidos de Objetos de Aprendizaje (OA) y rúbricas entre docentes de una misma área.
* Analítica académica avanzada para comparar el desempeño y logro de Resultados de Aprendizaje entre diferentes cohortes, sedes o programas.
* Integración con plataformas institucionales existentes (LMS como Moodle o sistemas de registro académico).
export type SyllabiaTemplateRow = { name: string; description: string };
export type SyllabiaTemplateAction = "topics" | "methodologies" | "activities" | "profiles";

export type SyllabiaCourseTemplate = {
  source: string;
  topics: SyllabiaTemplateRow[];
  methodologies: SyllabiaTemplateRow[];
  activities: SyllabiaTemplateRow[];
  entryProfile: string;
  exitProfile: string;
  masteryCriteria: Record<string, unknown>;
};

const usbTemplate: SyllabiaCourseTemplate = {
  source: "USB · Programa Analítico 2026B",
  topics: [
    ["Formulación de problemas y oportunidades de automatización", "Identificación del caso, necesidades, requerimientos y restricciones."],
    ["Funciones, módulos y reutilización de código", "Organización modular y reutilización de soluciones en Python."],
    ["Manejo de archivos y rutas", "Lectura, escritura, transformación y organización de archivos."],
    ["Modelado relacional y manejo de tablas", "Estructuración de información y reglas de integridad."],
    ["Integración con MariaDB", "Conexión e intercambio de información con bases de datos relacionales."],
    ["Validación de datos y reglas de negocio", "Controles de calidad, consistencia e integridad de la información."],
    ["Preparación y limpieza de datos", "Transformación de datos para análisis y generación de reportes."],
    ["Analítica de datos en Python", "Uso de herramientas de analítica e interpretación de resultados."],
    ["Consumo de servicios web y APIs", "Integración de servicios externos en una solución de software."],
    ["Tareas recurrentes y orientadas a eventos", "Automatización de procesos programados y disparados por eventos."],
    ["Proyecto aplicado de automatización", "Caso de estudio, construcción incremental, validación, resultados y sustentación."],
  ].map(([name, description]) => ({ name, description })),
  methodologies: [
    ["Aprendizaje Basado en Proyectos", "Proyecto aplicado articulado con el desarrollo de un caso de estudio."],
    ["Estudio de casos", "Análisis de una problemática real o contextualizada para orientar la solución."],
    ["Scrum y trabajo colaborativo", "Roles, sprints, seguimiento y entrega incremental de funcionalidades."],
    ["Fundamentación conceptual guiada", "Explicación de conceptos clave y toma de decisiones fundamentadas."],
    ["Talleres prácticos", "Aplicación inmediata en sala de cómputo y revisión del avance técnico."],
    ["Aprendizaje autónomo", "Consulta de documentación técnica y exploración de herramientas."],
    ["Sustentaciones técnicas", "Presentación y argumentación periódica de decisiones y resultados."],
  ].map(([name, description]) => ({ name, description })),
  activities: [
    ["Formulación del caso", "Identificar necesidades, requerimientos y restricciones del problema."],
    ["Diseño de arquitectura", "Analizar el contexto y proponer una arquitectura coherente."],
    ["Implementación incremental", "Construir la solución con Python, Django, MariaDB y herramientas de datos."],
    ["Análisis de datos", "Aplicar técnicas básicas de analítica e interpretar los resultados."],
    ["Validación técnica", "Probar el funcionamiento, beneficios y limitaciones de la solución."],
    ["Sustentación final", "Presentar la solución y justificar las decisiones técnicas, éticas y profesionales."],
  ].map(([name, description]) => ({ name, description })),
  entryProfile: "Se espera que el estudiante tenga bases de programación, análisis de problemas, arquitectura de software y trabajo colaborativo. También debe estar dispuesto a consultar documentación técnica y desarrollar un proyecto aplicado.",
  exitProfile: "Al finalizar, el estudiante formula un problema de ingeniería, diseña e implementa una solución automatizada, integra datos y servicios, valida su funcionamiento y comunica sus decisiones técnicas, beneficios, limitaciones e impactos.",
  masteryCriteria: { evidences: ["Caso de estudio delimitado", "Incremento funcional probado", "Análisis de datos interpretado", "Sustentación técnica argumentada"] },
};

const uscTemplate: SyllabiaCourseTemplate = {
  source: "USC · Formato de curso Algoritmos y Programación I",
  topics: [
    ["Introducción a la programación", "Algoritmos, datos y expresiones."],
    ["Pensamiento lógico y estructurado", "Diagramas de flujo y pseudocódigo."],
    ["Estructuras de selección", "Selección simple, compuesta, múltiple y anidada."],
    ["Estructuras de repetición", "Mientras-haga, haga-mientras, repita-hasta y para."],
    ["Arreglos unidimensionales", "Definición, creación, asignación y manejo con estructuras repetitivas."],
    ["Arreglos de dos dimensiones", "Definición, creación, asignación y manejo con estructuras repetitivas."],
    ["Funciones", "Declaración, definición, invocación, argumentos, retorno y paso por referencia."],
    ["Librerías de C", "Uso de stdio.h, conio.h, string.h, stdlib.h y math.h."],
  ].map(([name, description]) => ({ name, description })),
  methodologies: [
    ["Presentación de conceptos fundamentales", "Explicación guiada de los fundamentos de programación."],
    ["Ejemplos ilustrativos", "Desarrollo paso a paso de soluciones representativas."],
    ["Talleres de aplicación", "Práctica y revisión de conceptos en sala de cómputo."],
    ["Aprendizaje Basado en Problemas", "Resolución estructurada de problemas mediante algoritmos y código."],
  ].map(([name, description]) => ({ name, description })),
  activities: [
    ["Quiz de aplicación", "Revisión de conceptos y solución de ejercicios."],
    ["Taller de algoritmos", "Construcción de soluciones en pseudocódigo y diagramas de flujo."],
    ["Práctica con PSeInt", "Implementación y prueba de algoritmos en pseudocódigo."],
    ["Práctica con Dev-C++", "Implementación de soluciones en lenguaje C."],
    ["Parcial y examen final", "Evaluación de aplicación de conceptos y resolución de problemas."],
    ["Registro de evidencias en Moodle", "Entrega de soluciones y seguimiento del proceso de aprendizaje."],
  ].map(([name, description]) => ({ name, description })),
  entryProfile: "No se exige un prerrequisito formal. Se recomienda disposición para el razonamiento lógico, la resolución de problemas y la práctica constante en herramientas de programación.",
  exitProfile: "Al finalizar, el estudiante analiza problemas, diseña algoritmos, utiliza estructuras de selección y repetición, manipula arreglos, organiza soluciones mediante funciones e implementa programas básicos en C.",
  masteryCriteria: { evidences: ["Algoritmo en pseudocódigo", "Programa funcional", "Ejercicios con estructuras de control", "Solución con arreglos y funciones"] },
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function getSyllabiaCourseTemplate(course: { name: string; code?: string | null }): SyllabiaCourseTemplate | null {
  const name = normalize(course.name);
  const code = normalize(course.code ?? "");
  if (code === "79040" || name.includes("electiva de programacion")) return usbTemplate;
  if (code === "ei076" || name.includes("algoritmos y programacion i")) return uscTemplate;
  return null;
}

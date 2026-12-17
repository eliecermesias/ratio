export const syllabiaElementOptions = [
  { code: "description", label: "Descripción", description: "Presentación general del curso." },
  { code: "justification", label: "Justificación", description: "Pertinencia y fundamento del curso." },
  { code: "pendingRelations", label: "Objetivos educacionales", description: "PEO aplicables al programa." },
  { code: "curricularRelations", label: "Competencias y Resultados de Aprendizaje", description: "Relaciones C/RA y niveles I/R/A." },
  { code: "objectives", label: "Objetivos del curso", description: "Objetivo general y objetivos específicos." },
  { code: "topics", label: "Temas y subtemas", description: "Unidades, temas y subtemas." },
  { code: "methodologies", label: "Metodologías", description: "Estrategias metodológicas del curso." },
  { code: "evaluation", label: "Evaluación", description: "Criterios, cortes y actividades de evaluación." },
  { code: "entryProfile", label: "Perfil de ingreso", description: "Condiciones de entrada esperadas." },
  { code: "exitProfile", label: "Perfil de salida", description: "Resultados esperados al finalizar." },
  { code: "masteryCriteria", label: "Criterios de dominio", description: "Criterios usados por EvalIA." },
  { code: "agenda", label: "Agenda", description: "Planeación semanal del curso." },
  { code: "resources", label: "Recursos y software", description: "Recursos pedagógicos y tecnológicos." },
  { code: "bibliography", label: "Bibliografía", description: "Fuentes bibliográficas del curso." },
  { code: "policies", label: "Políticas del curso", description: "Reglas y acuerdos académicos." },
] as const;

export type SyllabiaElementCode = (typeof syllabiaElementOptions)[number]["code"];
export const defaultSyllabiaElementCodes: SyllabiaElementCode[] = syllabiaElementOptions.map((item) => item.code);
export const defaultSyllabiaElementOrder: SyllabiaElementCode[] = [...defaultSyllabiaElementCodes];

export function normalizeSyllabiaElementCodes(value: unknown): SyllabiaElementCode[] {
  if (!Array.isArray(value)) return [...defaultSyllabiaElementCodes];
  const allowed = new Set<string>(defaultSyllabiaElementCodes);
  return value.filter((item): item is SyllabiaElementCode => typeof item === "string" && allowed.has(item));
}

export function normalizeSyllabiaElementOrder(value: unknown): SyllabiaElementCode[] {
  if (!Array.isArray(value)) return [...defaultSyllabiaElementOrder];
  const allowed = new Set<string>(defaultSyllabiaElementOrder);
  const ordered = value.filter((item): item is SyllabiaElementCode => typeof item === "string" && allowed.has(item));
  return [...ordered, ...defaultSyllabiaElementOrder.filter((item) => !ordered.includes(item))];
}


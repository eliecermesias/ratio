import "dotenv/config";

import { importExternalFramework } from "../src/lib/syllabia/academic-configuration.ts";
import { prisma } from "../src/lib/prisma.ts";

const OPERATOR_ID = Number(process.argv.find((argument) => argument.startsWith("--operator-id="))?.slice("--operator-id=".length) ?? 1);
const applying = process.argv.includes("--apply");
const sourceUri = "https://www.abet.org/wp-content/uploads/2025/12/2026-2027_EAC_Criteria.pdf";
const usbDocuments = [
  "Context/documentos universidades/USB/ELECTIVA DE PROGRAMACIÓN/Programa Analitico - ELECTIVA DE PROGRAMACION - 2026B.docx",
  "Context/documentos universidades/USB/TÉCNICAS DE PROGRAMACIÓN AVANZ/Programa Analitico - TECNICAS DE PROGRAMACION AVANZADA - 2026B.docx",
];

const abetCriteria = [
  ["SO1", "an ability to identify, formulate, and solve complex engineering problems by applying principles of engineering, science, and mathematics."],
  ["SO2", "an ability to apply engineering design to produce solutions that meet specified needs with consideration of public health, safety, and welfare, as well as global, cultural, social, environmental, and economic factors."],
  ["SO3", "an ability to communicate effectively with a range of audiences."],
  ["SO4", "an ability to recognize ethical and professional responsibilities in engineering situations and make informed judgments, which must consider the impact of engineering solutions in global, economic, environmental, and societal contexts."],
  ["SO5", "an ability to function effectively on a team whose members together provide leadership, create a collaborative environment, establish goals, plan tasks, and meet objectives."],
  ["SO6", "an ability to develop and conduct appropriate experimentation, analyze and interpret data, and use engineering judgment to draw conclusions."],
  ["SO7", "an ability to acquire and apply new knowledge as needed, using appropriate learning strategies."],
] as const;

const usbCompetencies = [
  ["C1", "Capacidad para identificar, formular y resolver problemas complejos de ingeniería mediante la aplicación de principios de ingeniería, ciencias y matemáticas.", "SO1"],
  ["C2", "Capacidad de aplicar diseño en ingeniería para producir soluciones que satisfagan necesidades específicas, considerando tanto la salud pública, la seguridad y el bienestar, como factores de carácter global, cultural, social, ambiental y económico.", "SO2"],
  ["C3", "Capacidad para comunicarse de manera efectiva con diversas audiencias.", "SO3"],
  ["C4", "Capacidad de reconocer las responsabilidades éticas y profesionales en situaciones de ingeniería y de emitir juicios informados, que deben considerar el impacto de las soluciones de ingeniería en contextos globales, económicos, ambientales y sociales.", "SO4"],
  ["C5", "Capacidad para desempeñarse efectivamente en un equipo de trabajo cuyos miembros en conjunto brindan liderazgo, generan un ambiente colaborativo e incluyente, establecen metas, planean actividades y cumplen objetivos.", "SO5"],
  ["C6", "Capacidad para desarrollar y llevar a cabo la experimentación adecuada, analizar e interpretar datos y obtener conclusiones mediante un juicio de ingeniería.", "SO6"],
  ["C7", "Capacidad para adquirir y aplicar nuevo conocimiento de acuerdo a las necesidades, empleando estrategias de aprendizaje apropiadas.", "SO7"],
] as const;

const usbLearningOutcomes = [
  ["C1-RA1", "Identifica un problema complejo en ingeniería donde se requiere aplicar conocimientos de matemáticas, ciencias e ingeniería.", "C1"],
  ["C1-RA2", "Formula un problema complejo en ingeniería, basado en conocimientos de matemáticas, ciencias, e ingeniería.", "C1"],
  ["C1-RA3", "Resuelve un problema complejo en ingeniería, aplicando conocimientos de matemáticas, ciencias e ingeniería.", "C1"],
  ["C2-RA1", "Identifica necesidades específicas para producir una solución en ingeniería.", "C2"],
  ["C2-RA2", "Analiza factores de salud pública, seguridad y bienestar, así como factores globales, culturales, sociales, ambientales y económicos, para producir una solución en ingeniería.", "C2"],
  ["C2-RA3", "Diseña soluciones en ingeniería, incorporando requerimientos, restricciones, técnicas, metodologías, normas y estándares acordes con las necesidades específicas.", "C2"],
  ["C3-RA1", "Explicación de la temática de interés a comunicar.", "C3"],
  ["C3-RA2", "Uso de elementos efectivos para la comunicación.", "C3"],
  ["C3-RA3", "Selección de mecanismos y estrategias de comunicación acorde con la audiencia.", "C3"],
  ["C4-RA1", "Identifica y describe aspectos éticos en una situación dada desde la perspectiva de la ingeniería.", "C4"],
  ["C4-RA2", "Emite juicios sobre una solución de ingeniería integrando múltiples contextos.", "C4"],
  ["C5-RA1", "Desempeña sus funciones en el equipo de trabajo de acuerdo con su rol.", "C5"],
  ["C5-RA2", "Establece sus metas, planea sus actividades y cumple sus objetivos en el equipo de trabajo.", "C5"],
  ["C5-RA3", "Demuestra liderazgo en el equipo, generando un ambiente colaborativo e incluyente.", "C5"],
  ["C6-RA1", "Planea un experimento teniendo en cuenta el uso apropiado de recursos, utilizando herramientas y técnicas de ingeniería.", "C6"],
  ["C6-RA2", "Realiza el experimento y adquiere datos.", "C6"],
  ["C6-RA3", "Interpreta y analiza los resultados obtenidos con el experimento utilizando herramientas y técnicas de ingeniería.", "C6"],
  ["C6-RA4", "Obtiene conclusiones mediante un juicio de ingeniería.", "C6"],
  ["C7-RA1", "Adquiere nuevo conocimiento de forma autónoma empleando estrategias de aprendizaje.", "C7"],
  ["C7-RA2", "Aplica el conocimiento adquirido de forma autónoma, en una situación de ingeniería.", "C7"],
] as const;

const programs = [
  [30052, "Ingeniería Biomédica"],
  [30073, "Ingeniería Multimedia"],
  [30049, "Ingeniería Industrial"],
  [30079, "Ingeniería Agroindustrial"],
  [30048, "Ingeniería Electrónica"],
  [30115, "Ingeniería de Sistemas"],
] as const;

const usbPeos: Record<number, Array<[string, string, "INSTITUTION" | "FACULTY" | "PROGRAM", string]>> = {
  30052: [
    ["PEO1", "Se caracterizará por su actitud ética y formación humanística, con relación al proceder en su profesión, impactando positivamente en las organizaciones, la sociedad y la preservación del medio ambiente.", "INSTITUTION", "Profesional integral"],
    ["PEO2", "Mantendrá una participación efectiva al interior de equipos de trabajo, en la gestión de proyectos en el ámbito de la ingeniería, el diseño y la comunicación.", "FACULTY", "Liderazgo"],
    ["PEO3", "Estará ejerciendo en el campo de la Ingeniería Biomédica o afines, aplicando habilidades científicas y tecnológicas a la solución de problemas del sector salud, comprometido con el cuidado del medio ambiente y con la actualización profesional permanente.", "PROGRAM", "Profesional Competente"],
  ],
  30073: [
    ["PEO1", "Se caracterizará por su actitud ética y formación humanística, con relación al proceder en su profesión, impactando positivamente en las organizaciones, la sociedad y la preservación del medio ambiente.", "INSTITUTION", "Profesional integral"],
    ["PEO2", "Mantendrá una participación efectiva al interior de equipos de trabajo, en la gestión de proyectos en el ámbito de la ingeniería, el diseño y la comunicación.", "FACULTY", "Liderazgo"],
    ["PEO3", "Generará valor a las organizaciones mediante un análisis creativo, aportando una mejora en los procesos en cuanto a la gestión de la información y la comunicación digital.", "PROGRAM", "Profesional Competente"],
  ],
  30049: [
    ["PEO1", "Se caracterizará por su actitud ética y formación humanística, con relación al proceder en su profesión, impactando positivamente en las organizaciones, la sociedad y la preservación del medio ambiente.", "INSTITUTION", "Profesional integral"],
    ["PEO2", "Mantendrá una participación efectiva al interior de las organizaciones, en la gestión de proyectos y el liderazgo de procesos, con enfoque de mejoramiento continuo y aplicando métodos de ingeniería.", "FACULTY", "Liderazgo"],
    ["PEO3", "Estará ejerciendo en los campos de su profesión, al diseñar e implementar soluciones de ingeniería en sistemas productivos de bienes y servicios, utilizando herramientas tecnológicas y de información que permitan optimizar los recursos y tomar decisiones en tiempo real, manteniendo un compromiso permanente con su actualización profesional.", "PROGRAM", "Profesional Competente"],
  ],
  30079: [
    ["PEO1", "Se caracterizará por su actitud ética y formación humanística, con relación al proceder en su profesión, impactando positivamente en las organizaciones, la sociedad y la preservación del medio ambiente.", "INSTITUTION", "Profesional integral"],
    ["PEO2", "Mantendrá una participación efectiva dentro de las organizaciones, en la gestión y liderazgo de proyectos y procesos agroindustriales, aplicando métodos de ingeniería e innovación.", "FACULTY", "Liderazgo"],
    ["PEO3", "Tendrá la capacidad de diseñar y gestionar procesos y productos para el sector agroindustrial alimentario y no alimentario, que contribuyan a la generación de valor agregado de los recursos naturales bajo principios de calidad, sustentabilidad y responsabilidad social.", "PROGRAM", "Profesional Competente"],
  ],
  30048: [
    ["PEO1", "Se caracterizará por su actitud ética y formación humanística, con relación al proceder en su profesión, impactando positivamente en las organizaciones, la sociedad y la preservación del medio ambiente.", "INSTITUTION", "Profesional integral"],
    ["PEO2", "Mantendrá una participación efectiva al interior de grupos de trabajo y en la gestión de proyectos con enfoque proactivo, recursivo y de innovación, en su ejercicio profesional.", "FACULTY", "Liderazgo"],
    ["PEO3", "Estará ejerciendo en los campos de la ingeniería electrónica aplicando competencias y habilidades científicas y tecnológicas a problemas de su entorno y comprometido con su permanente actualización profesional.", "PROGRAM", "Profesional Competente"],
  ],
  30115: [
    ["PEO1", "Se caracterizará por su actitud ética y formación humanística, con relación al proceder en su profesión, impactando positivamente en las organizaciones, la sociedad y la preservación del medio ambiente.", "INSTITUTION", "Profesional integral"],
    ["PEO2", "Mantendrá una participación efectiva al interior de grupos de trabajo, en la gestión de proyectos, y la aplicación de procesos de construcción de software.", "FACULTY", "Liderazgo"],
    ["PEO3", "Estará ejerciendo en los campos de la ingeniería de software, mediante competencias propias de su profesión, y manteniendo un interés por un crecimiento profesional sostenido.", "PROGRAM", "Profesional Competente"],
  ],
};

const usbPeoEnglish: Record<number, Record<string, string>> = {
  30052: {
    PEO1: "Will be characterized by an ethical attitude and humanistic education in relation to professional conduct, positively impacting organizations, society, and the preservation of the environment.",
    PEO2: "Will maintain effective participation within work teams in the management of projects in the fields of engineering, design, and communication.",
    PEO3: "Will practice in the field of Biomedical Engineering or related areas, applying scientific and technological skills to solve problems in the health sector, committed to environmental care and continuous professional development.",
  },
  30073: {
    PEO1: "Will be characterized by an ethical attitude and humanistic education in relation to professional conduct, positively impacting organizations, society, and the preservation of the environment.",
    PEO2: "Will maintain effective participation within work teams in the management of projects in the fields of engineering, design, and communication.",
    PEO3: "Will generate value for organizations through creative analysis, contributing to process improvements in information management and digital communication.",
  },
  30049: {
    PEO1: "Will be characterized by an ethical attitude and humanistic education in relation to professional conduct, positively impacting organizations, society, and the preservation of the environment.",
    PEO2: "Will maintain effective participation within organizations in project management and process leadership, with a focus on continuous improvement and the application of engineering methods.",
    PEO3: "Will practice in the fields of the profession by designing and implementing engineering solutions in production systems for goods and services, using technological and information tools to optimize resources and make real-time decisions, while maintaining a permanent commitment to professional development.",
  },
  30079: {
    PEO1: "Will be characterized by an ethical attitude and humanistic education in relation to professional conduct, positively impacting organizations, society, and the preservation of the environment.",
    PEO2: "Will maintain effective participation within organizations in the management and leadership of agro-industrial projects and processes, applying engineering methods and innovation.",
    PEO3: "Will be capable of designing and managing processes and products for the food and non-food agro-industrial sector, contributing to the generation of added value from natural resources under principles of quality, sustainability, and social responsibility.",
  },
  30048: {
    PEO1: "Will be characterized by an ethical attitude and humanistic education in relation to professional conduct, positively impacting organizations, society, and the preservation of the environment.",
    PEO2: "Will maintain effective participation within work groups and in project management, with a proactive, resourceful, and innovative approach in professional practice.",
    PEO3: "Will practice in the fields of electronic engineering, applying scientific and technological competencies and skills to problems in the surrounding environment, and committed to continuous professional development.",
  },
  30115: {
    PEO1: "Will be characterized by an ethical attitude and humanistic education in relation to professional conduct, positively impacting organizations, society, and the preservation of the environment.",
    PEO2: "Will maintain effective participation within work teams in project management and the application of software construction processes.",
    PEO3: "Will practice in the fields of software engineering through competencies specific to the profession, while maintaining an interest in sustained professional growth.",
  },
};

const evidence = `Importación controlada solicitada para USB Cali. Comparación contra ${usbDocuments.join(" y ")}; sección 4, Competencias (C) y Resultados de Aprendizaje (RA), y nota "Competencia = Student Outcome (SO)". La fuente normativa es ABET EAC 2026-2027; la evidencia académica formal de aprobación de ciclo/comisión debe registrarse antes de producción.`;

async function ensureLocalReference(programId: number, type: "PEO" | "COMPETENCY" | "RA", code: string, title: string, externalCode: string | null, scopeLabel: string | null = null, scope: "INSTITUTION" | "FACULTY" | "PROGRAM" = "PROGRAM", titleEnglish: string | null = null) {
  const existing = await prisma.curricularReference.findFirst({ where: { programId, type, OR: [{ code }, { title }] }, orderBy: { version: "desc" } });
  if (existing) {
    if (!applying) return existing;
    return prisma.curricularReference.update({ where: { id: existing.id }, data: { code, title, titleEnglish, scopeLabel, externalCode, origin: "PROGRAM", scope, status: "PUBLISHED", isActive: true, sourceEvidence: evidence, immutable: false } });
  }
  if (!applying) return { id: -1, type, code, title } as { id: number; type: typeof type; code: string; title: string };
  return prisma.curricularReference.create({ data: { institutionId: 685, programId, type, code, title, titleEnglish, scopeLabel, externalCode, origin: "PROGRAM", scope, version: 1, status: "PUBLISHED", sourceEvidence: evidence, immutable: false, createdById: OPERATOR_ID } });
}

async function ensureRelationship(programId: number, fromReferenceId: number, toReferenceId: number, relationType: "SUPPORTS" | "SATISFIES") {
  const existing = await prisma.curricularReferenceRelationship.findFirst({ where: { programId, fromReferenceId, toReferenceId, relationType, status: "PUBLISHED" } });
  if (existing || !applying) return existing;
  return prisma.curricularReferenceRelationship.create({ data: { institutionId: 685, programId, fromReferenceId, toReferenceId, relationType, version: 1, status: "PUBLISHED", immutable: false, createdById: OPERATOR_ID } });
}

async function main() {
  const manifest = {
    code: "ABET",
    name: "ABET Criteria for Accrediting Engineering Programs",
    provider: "ABET",
    version: "2026-2027 EAC",
    sourceKind: "OFFICIAL_PUBLICATION" as const,
    sourceUri,
    evidence,
    criteria: abetCriteria.map(([code, title]) => ({ code, title, externalCode: code })),
  };
  console.log(`${applying ? "APPLY" : "DRY-RUN"}: ABET ${manifest.version} para ${programs.length} programas USB`);
  for (const [programId, programName] of programs) {
    const program = await prisma.academicProgramCatalogEntry.findFirst({ where: { id: programId, institutionId: 685 }, select: { id: true, localNameOverride: true, officialName: true } });
    if (!program) throw new Error(`No se encontró el programa USB ${programId} (${programName}).`);
    if (applying) await importExternalFramework(OPERATOR_ID, programId, manifest);
    const frameworkReferences = await prisma.curricularReference.findMany({ where: { programId, type: "FRAMEWORK_CRITERION", frameworkCode: "ABET", code: { in: abetCriteria.map(([code]) => code) }, isActive: true }, select: { id: true, code: true } });
    const competencyByCode = new Map<string, { id: number; code: string }>();
    for (const [code, title, externalCode] of usbCompetencies) {
      const reference = await ensureLocalReference(programId, "COMPETENCY", code, title, externalCode);
      competencyByCode.set(code, reference);
    }
    const outcomeByCode = new Map<string, { id: number; code: string }>();
    for (const [index, [outcomeKey, title, competencyCode]] of usbLearningOutcomes.entries()) {
      const referenceCode = `RA${index + 1}`;
      const reference = await ensureLocalReference(programId, "RA", referenceCode, title, competencyCode);
      outcomeByCode.set(outcomeKey, reference);
      await ensureRelationship(programId, competencyByCode.get(competencyCode)?.id ?? -1, reference.id, "SUPPORTS");
    }
    for (const [code, title, scope, scopeLabel] of usbPeos[programId] ?? []) await ensureLocalReference(programId, "PEO", code, title, null, scopeLabel, scope, usbPeoEnglish[programId]?.[code] ?? null);
    for (const [competencyCode, , externalCode] of usbCompetencies) {
      const framework = frameworkReferences.find((reference) => reference.code === externalCode);
      if (!framework) continue;
      for (const [outcomeCode] of usbLearningOutcomes.filter(([, , parent]) => parent === competencyCode)) {
        const outcome = outcomeByCode.get(outcomeCode);
        if (outcome) await ensureRelationship(programId, framework.id, outcome.id, "SATISFIES");
      }
    }
    console.log(`- ${programName} (${programId}): ${frameworkReferences.length || 7} SO, ${usbPeos[programId]?.length ?? 0} PEO, ${usbCompetencies.length} C, ${usbLearningOutcomes.length} RA`);
  }
  if (applying) {
    const [frameworks, references, relationships] = await Promise.all([
      prisma.externalFramework.count({ where: { code: "ABET", version: "2026-2027 EAC" } }),
      prisma.curricularReference.count({ where: { institutionId: 685, programId: { in: programs.map(([id]) => id) }, isActive: true, type: { in: ["PEO", "FRAMEWORK_CRITERION", "COMPETENCY", "RA"] } } }),
      prisma.curricularReferenceRelationship.count({ where: { institutionId: 685, programId: { in: programs.map(([id]) => id) }, status: "PUBLISHED" } }),
    ]);
    console.log(`Resultado: ${frameworks} marco, ${references} referencias y ${relationships} relaciones publicadas.`);
  }
}

main().catch(async (error) => {
  console.error(error instanceof Error ? error.message : error);
  await prisma.$disconnect();
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});

import type { Prisma } from "../../generated/prisma/client.ts";
import { createDefaultRatioAiToolRegistry, type RatioAiContext } from "../ai/contracts.ts";
import { executeRatioAiTask } from "../ai/runtime.ts";
import { prisma } from "../prisma.ts";
import { assertSessionPlanCanBeShared, parsePlaneaIASessionPlanProposal } from "./session-plan-policy.ts";

const SESSION_PLAN_RESPONSE_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    objective: { type: "string", maxLength: 240 },
    pedagogicalRationale: { type: "string", maxLength: 360 },
    sequence: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", properties: { order: { type: "integer" }, phase: { type: "string", maxLength: 40 }, activity: { type: "string", maxLength: 180 }, minutes: { type: "number", minimum: 1 }, methodology: { type: "string", maxLength: 120 } }, required: ["order", "phase", "activity", "minutes", "methodology"], additionalProperties: false } },
    materials: { type: "array", maxItems: 5, items: { type: "string", maxLength: 120 } },
    formativeAssessment: { type: "string", maxLength: 240 },
    teacherQuestions: { type: "array", maxItems: 5, items: { type: "string", maxLength: 180 } },
    studentEvidence: { type: "string", maxLength: 320 },
    differentiation: { type: "array", maxItems: 4, items: { type: "string", maxLength: 180 } },
    alternatives: { type: "array", maxItems: 4, items: { type: "string", maxLength: 180 } },
    constraints: { type: "array", maxItems: 5, items: { type: "string", maxLength: 120 } },
  },
  required: ["objective", "pedagogicalRationale", "sequence", "materials", "formativeAssessment", "teacherQuestions", "studentEvidence", "differentiation", "alternatives", "constraints"],
  additionalProperties: false,
};

function promptForPlan(input: { durationMinutes: number; modality: string; location?: string | null; resources?: string | null; instruction?: string | null; locale?: string; selected: Array<{ sessionLabel: string; topic: string; learningOutcomes: string[]; activities: string[]; resources: string[]; teacherStrategy: string[]; studentStrategy: string[]; teacherHours: number | null; independentHours: number | null; objectiveCodes: string[]; relationKeys: string[] }> }) {
  const agenda = input.selected.map((item) => ({ session: item.sessionLabel, topic: item.topic, learningOutcomes: item.learningOutcomes, activities: item.activities, teacherStrategy: item.teacherStrategy, studentStrategy: item.studentStrategy, teacherHours: item.teacherHours, independentHours: item.independentHours, resources: item.resources, objectiveCodes: item.objectiveCodes, relationKeys: item.relationKeys }));
  const responseLanguage = input.locale === "en"
    ? "Respond entirely in English, including every string inside the JSON."
    : "Responde completamente en español, incluyendo cada texto dentro del JSON.";
  return [
    "Actúa como asesor pedagógico universitario y diseña una clase activa, concreta y exigente intelectualmente.",
    "Devuelve únicamente JSON válido. No expongas una cadena de pensamiento interna: entrega una fundamentación pedagógica breve, decisiones didácticas observables e ideas que el docente pueda aplicar.",
    responseLanguage,
    `Duración disponible: ${input.durationMinutes} minutos. Modalidad: ${input.modality}. Ambiente: ${input.location ?? "no especificado"}. Recursos disponibles: ${input.resources ?? "no especificados"}.`,
    input.instruction?.trim() ? `Instrucción adicional del docente: ${input.instruction.trim()}` : "",
    `Temas seleccionados de SyllabIA: ${JSON.stringify(agenda)}`,
    'Incluye: objective, pedagogicalRationale, sequence, materials, formativeAssessment, teacherQuestions, studentEvidence, differentiation, alternatives y constraints. En sequence usa las fases Apertura, Desarrollo y Cierre; explica qué hace el docente y qué reto cognitivo enfrentan los estudiantes dentro de activity. Usa entre 2 y 4 actividades equilibradas en el tiempo.',
    'Las preguntas deben provocar análisis, aplicación o argumentación, no solo recordar definiciones. differentiation debe proponer apoyos para distintos ritmos y alternatives debe ofrecer una salida si falla un recurso o el grupo no comprende.',
    "Mantén exactamente los temas seleccionados de SyllabIA; no cambies el curso ni respondas con contenidos genéricos de otra asignatura. No inventes resultados de aprendizaje ni presentes materiales no incluidos como disponibles; señala las restricciones en constraints. Si no hay materiales, usa [] y diseña una alternativa que no dependa de ellos.",
  ].join("\n");
}

function buildSessionPlanRecovery(input: { durationMinutes: number; locale?: string; selected: Array<{ topic: string; activities: string[]; teacherStrategy: string[]; resources: string[] }> }) {
  const sourceActivities = input.selected.flatMap((item) => item.activities.length ? item.activities : item.teacherStrategy).filter(Boolean).slice(0, 4);
  const activities = sourceActivities.length ? sourceActivities : input.selected.map((item) => item.topic).filter(Boolean).slice(0, 3);
  const minutes = Math.max(1, Math.floor(input.durationMinutes / Math.max(activities.length, 1)));
  const topics = input.selected.map((item) => item.topic).filter(Boolean);
  const english = input.locale === "en";
  const phase = (index: number) => index === 0 ? (english ? "Opening" : "Apertura") : index === activities.length - 1 ? (english ? "Closing" : "Cierre") : (english ? "Development" : "Desarrollo");
  return {
    objective: english ? `Develop the selected topics: ${topics.join(", ") || "session topic"}.` : `Desarrollar los temas seleccionados: ${topics.join(", ") || "tema de la sesión"}.`,
    pedagogicalRationale: english ? "The session connects prior knowledge with guided application and final evidence so students can explain and use the concept, not just repeat it." : "La sesión conecta los saberes previos con una aplicación guiada y una evidencia final, de modo que el estudiante pueda explicar y usar el concepto, no solo repetirlo.",
    sequence: activities.map((activity, index) => ({ order: index + 1, phase: phase(index), activity, minutes, methodology: index === 0 ? (english ? "Prior knowledge activation" : "Activación de saberes previos") : index === activities.length - 1 ? (english ? "Evidence-based closing and feedback" : "Cierre con evidencia y retroalimentación") : (english ? "Guided active learning" : "Aprendizaje activo guiado") })),
    materials: [...new Set(input.selected.flatMap((item) => item.resources).filter(Boolean))].slice(0, 5),
    formativeAssessment: english ? "Check understanding through brief evidence of application or explanation of the topic." : "Verificar la comprensión mediante una evidencia breve de aplicación o explicación del tema trabajado.",
    teacherQuestions: topics.slice(0, 3).map((topic) => english ? `How would you justify a decision related to ${topic}?` : `¿Cómo justificarías una decisión relacionada con ${topic}?`),
    studentEvidence: english ? "A brief explanation, applied procedure, or reasoned solution to the session challenge." : "Una explicación breve, un procedimiento aplicado o una solución argumentada al reto de la sesión.",
    differentiation: [english ? "Offer a solved example and step-by-step guide to anyone who needs it; allow an extension for faster learners." : "Ofrecer un ejemplo resuelto y una guía de pasos a quien lo necesite; permitir una ampliación a quienes avancen más rápido."],
    alternatives: [english ? "If a resource fails, analyze the agenda example and preserve the evidence on the board or in the notebook." : "Si falla un recurso, realizar el análisis con el ejemplo de la agenda y conservar la evidencia en el tablero o cuaderno."],
    constraints: [english ? "Draft completed with technical support from the SyllabIA agenda; review before approval." : "Borrador completado con respaldo técnico a partir de la agenda de SyllabIA; revisar antes de aprobar."],
  };
}

export async function generatePlaneaIASessionPlanProposal(input: { userId: number; institutionId: number; sessionPlanId: number; durationMinutes: number; modality: string; location?: string | null; resources?: string | null; instruction?: string | null; locale?: string }) {
  const plan = await prisma.planeaIASessionPlan.findFirst({ where: { id: input.sessionPlanId, institutionId: input.institutionId, createdById: input.userId }, include: { agendaSelections: true } });
  if (!plan) throw new Error("El plan no existe o no pertenece a tu contexto institucional.");
  const selected = plan.agendaSelections.map((selection) => { const snapshot = selection.agendaItemSnapshot as Record<string, unknown>; const list = (key: string) => Array.isArray(snapshot[key]) ? snapshot[key].filter((value): value is string => typeof value === "string") : []; const number = (key: string) => typeof snapshot[key] === "number" ? snapshot[key] as number : null; return { sessionLabel: typeof snapshot.sessionLabel === "string" ? snapshot.sessionLabel : "", topic: typeof snapshot.topic === "string" ? snapshot.topic : "", learningOutcomes: list("learningOutcomes"), activities: list("activities"), teacherStrategy: list("teacherStrategy"), studentStrategy: list("studentStrategy"), resources: list("resources"), teacherHours: number("teacherHours"), independentHours: number("independentHours"), objectiveCodes: list("objectiveCodes"), relationKeys: list("relationKeys") }; });
  const context: RatioAiContext = { contractVersion: "ratio-ai-context.v1", userId: input.userId, institutionId: input.institutionId, module: "PLANEIA", purpose: "Generar propuesta editable de plan de sesión", scope: { institutionId: input.institutionId, programId: plan.programId, courseId: plan.courseId, academicPeriodId: plan.academicPeriodId, groupId: undefined, sessionId: plan.id, teachingAssignmentId: plan.teachingAssignmentId ?? undefined } };
  const tool = createDefaultRatioAiToolRegistry().get("read_syllabia_agenda");
  if (!tool) throw new Error("La capacidad de consulta de agenda no está disponible.");
  const basePrompt = promptForPlan({ durationMinutes: input.durationMinutes, modality: input.modality, location: input.location, resources: input.resources, instruction: input.instruction, locale: input.locale, selected });
  let result = await executeRatioAiTask(prisma, { context, tool, prompt: basePrompt, responseFormat: "json", responseSchema: SESSION_PLAN_RESPONSE_SCHEMA, maxOutputTokens: 1024 });
  let content;
  let recovered = false;
  try {
    content = parsePlaneaIASessionPlanProposal(result.response);
  } catch {
    if (result.provider === "OLLAMA_LOCAL" || result.provider === "RATIO_MANAGED") {
      content = buildSessionPlanRecovery({ durationMinutes: input.durationMinutes, locale: input.locale, selected });
      recovered = true;
    } else {
      result = await executeRatioAiTask(prisma, { context, tool, prompt: `${basePrompt}\n\nLa respuesta anterior no cumplió el contrato. Regenera desde cero y devuelve únicamente un objeto JSON completo. No omitas la fundamentación, las preguntas ni la evidencia de aprendizaje.`, responseFormat: "json", responseSchema: SESSION_PLAN_RESPONSE_SCHEMA, maxOutputTokens: 1024 });
      content = parsePlaneaIASessionPlanProposal(result.response);
    }
  }
  return { contractVersion: "ratio-ai-proposal.v1" as const, kind: "SESSION_PLAN" as const, status: "DRAFT" as const, reviewed: false as const, generatedAt: new Date().toISOString(), context: { institutionId: input.institutionId, module: "PLANEIA" as const, scope: context.scope }, sourceReferences: plan.agendaSelections.map((selection) => selection.agendaItemId), content, provider: result.provider, usedFallback: result.usedFallback || recovered };
}

export async function approvePlaneaIASessionPlan(input: { actorId: number; institutionId: number; sessionPlanId: number; content: Prisma.InputJsonValue }) {
  const current = await prisma.planeaIASessionPlan.findFirst({ where: { id: input.sessionPlanId, institutionId: input.institutionId }, select: { id: true, createdById: true, status: true } });
  if (!current) throw new Error("El plan no existe en la IES activa.");
  if (current.status === "ARCHIVED") throw new Error("El plan archivado es de solo lectura.");
  return prisma.$transaction(async (tx) => {
    const plan = await tx.planeaIASessionPlan.update({ where: { id: input.sessionPlanId }, data: { content: input.content, status: "APPROVED", reviewedById: input.actorId, reviewedAt: new Date() } });
    await tx.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, action: "PLANEAIA_SESSION_PLAN_APPROVED", resourceType: "PlaneaIASessionPlan", resourceId: String(plan.id), result: "SUCCESS", changes: { createdById: current.createdById, humanReview: true } } });
    return plan;
  });
}

export async function assertPlaneaIASessionPlanCanBeShared(input: { institutionId: number; sessionPlanId: number }) {
  const plan = await prisma.planeaIASessionPlan.findFirst({ where: { id: input.sessionPlanId, institutionId: input.institutionId }, select: { status: true, reviewedAt: true } });
  if (!plan) throw new Error("El plan no existe en la IES activa.");
  return assertSessionPlanCanBeShared(plan.status, plan.reviewedAt);
}

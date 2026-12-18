import type { Prisma } from "../../generated/prisma/client.ts";
import { createDefaultRatioAiToolRegistry, type RatioAiContext } from "../ai/contracts.ts";
import { executeRatioAiTask } from "../ai/runtime.ts";
import { prisma } from "../prisma.ts";
import { assertSessionPlanCanBeShared, parsePlaneaIASessionPlanProposal } from "./session-plan-policy.ts";

function promptForPlan(input: { durationMinutes: number; modality: string; location?: string | null; resources?: string | null; selected: Array<{ sessionLabel: string; topic: string; learningOutcomes: string[]; activities: string[]; resources: string[] }> }) {
  const agenda = input.selected.map((item) => ({ session: item.sessionLabel, topic: item.topic, learningOutcomes: item.learningOutcomes, activities: item.activities, resources: item.resources }));
  return [
    "Genera una propuesta de plan de sesión para un docente universitario.",
    "Devuelve únicamente JSON válido con las claves objective, sequence, materials, formativeAssessment y constraints.",
    `Duración disponible: ${input.durationMinutes} minutos. Modalidad: ${input.modality}. Ambiente: ${input.location ?? "no especificado"}. Recursos disponibles: ${input.resources ?? "no especificados"}.`,
    `Temas publicados seleccionados de SyllabIA: ${JSON.stringify(agenda)}`,
    "No inventes resultados de aprendizaje ni presentes materiales no incluidos como disponibles; señala las restricciones en constraints.",
  ].join("\n");
}

export async function generatePlaneaIASessionPlanProposal(input: { userId: number; institutionId: number; sessionPlanId: number; durationMinutes: number; modality: string; location?: string | null; resources?: string | null }) {
  const plan = await prisma.planeaIASessionPlan.findFirst({ where: { id: input.sessionPlanId, institutionId: input.institutionId, createdById: input.userId }, include: { agendaSelections: true } });
  if (!plan) throw new Error("El plan no existe o no pertenece a tu contexto institucional.");
  const selected = plan.agendaSelections.map((selection) => { const snapshot = selection.agendaItemSnapshot as Record<string, unknown>; return { sessionLabel: typeof snapshot.sessionLabel === "string" ? snapshot.sessionLabel : "", topic: typeof snapshot.topic === "string" ? snapshot.topic : "", learningOutcomes: Array.isArray(snapshot.learningOutcomes) ? snapshot.learningOutcomes.filter((value): value is string => typeof value === "string") : [], activities: Array.isArray(snapshot.activities) ? snapshot.activities.filter((value): value is string => typeof value === "string") : [], resources: Array.isArray(snapshot.resources) ? snapshot.resources.filter((value): value is string => typeof value === "string") : [] }; });
  const context: RatioAiContext = { contractVersion: "ratio-ai-context.v1", userId: input.userId, institutionId: input.institutionId, module: "PLANEIA", purpose: "Generar propuesta editable de plan de sesión", scope: { institutionId: input.institutionId, programId: plan.programId, courseId: plan.courseId, academicPeriodId: plan.academicPeriodId, groupId: undefined, sessionId: plan.id, teachingAssignmentId: plan.teachingAssignmentId ?? undefined } };
  const tool = createDefaultRatioAiToolRegistry().get("read_syllabia_agenda");
  if (!tool) throw new Error("La capacidad de consulta de agenda no está disponible.");
  const result = await executeRatioAiTask(prisma, { context, tool, prompt: promptForPlan({ durationMinutes: input.durationMinutes, modality: input.modality, location: input.location, resources: input.resources, selected }) });
  const content = parsePlaneaIASessionPlanProposal(result.response);
  return { contractVersion: "ratio-ai-proposal.v1" as const, kind: "SESSION_PLAN" as const, status: "DRAFT" as const, reviewed: false as const, generatedAt: new Date().toISOString(), context: { institutionId: input.institutionId, module: "PLANEIA" as const, scope: context.scope }, sourceReferences: plan.agendaSelections.map((selection) => selection.agendaItemId), content, provider: result.provider, usedFallback: result.usedFallback };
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

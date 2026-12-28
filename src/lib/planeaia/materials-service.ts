import type { Prisma } from "../../generated/prisma/client.ts";
import { prisma } from "../prisma.ts";
import { normalizePlaneaIAMaterialCandidate, withTimeout, type PlaneaIAMaterialCandidate } from "./materials-policy.ts";

export type PlaneaIAMaterialSource = { id: string; kind: "INSTITUTIONAL" | "EXTERNAL"; search: (query: string) => Promise<PlaneaIAMaterialCandidate[]> };

export async function searchPlaneaIAMaterials(input: { query: string; sources: PlaneaIAMaterialSource[]; timeoutMs?: number }) {
  const query = input.query.trim();
  if (!query) throw new Error("Indica un tema o concepto para buscar materiales.");
  const timeoutMs = input.timeoutMs ?? 4000;
  const timedOutSources: string[] = [];
  const failedSources: string[] = [];
  const results = (await Promise.all(input.sources.map(async (source) => {
    try { return await withTimeout(source.search(query), timeoutMs, () => timedOutSources.push(source.id)); } catch { failedSources.push(source.id); return []; }
  }))).flat().map(normalizePlaneaIAMaterialCandidate);
  return { query, results, timedOutSources, failedSources };
}

export async function savePlaneaIAMaterialSuggestions(input: { actorId: number; institutionId: number; sessionPlanId: number; courseId: number; agendaItemId?: string | null; results: PlaneaIAMaterialCandidate[] }) {
  const plan = await prisma.planeaIASessionPlan.findFirst({ where: { id: input.sessionPlanId, institutionId: input.institutionId, courseId: input.courseId }, select: { id: true } });
  if (!plan) throw new Error("El plan de sesión no pertenece a la IES o curso activos.");
  const normalized = input.results.map(normalizePlaneaIAMaterialCandidate);
  return prisma.$transaction(async (tx) => {
    const created = await Promise.all(normalized.map((result) => tx.planeaIAMaterialSuggestion.create({ data: { institutionId: input.institutionId, sessionPlanId: input.sessionPlanId, courseId: input.courseId, agendaItemId: input.agendaItemId ?? null, title: result.title, materialType: result.materialType, sourceUrl: result.sourceUrl, sourceIdentifier: result.sourceIdentifier, provenance: result.provenance, license: result.license, relevanceReason: result.relevanceReason, verificationStatus: result.verificationStatus, provider: result.provider, metadata: result.metadata as Prisma.InputJsonValue, createdById: input.actorId } })));
    await tx.auditEvent.create({ data: { actorId: input.actorId, institutionId: input.institutionId, action: "PLANEAIA_MATERIALS_SEARCH_SAVED", resourceType: "PlaneaIAMaterialSuggestion", result: "SUCCESS", changes: { sessionPlanId: input.sessionPlanId, courseId: input.courseId, resultCount: created.length, verifiedCount: created.filter((item) => item.verificationStatus === "VERIFIED").length } } });
    return created;
  });
}

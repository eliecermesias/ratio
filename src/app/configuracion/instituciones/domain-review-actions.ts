"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSuperadmin } from "@/lib/catalog/access";
import { reviewInstitutionDomain } from "@/lib/identity/domain-review";

export type DomainReviewState = { error?: string; ok?: boolean };

export async function reviewInstitutionDomainAction(_state: DomainReviewState, formData: FormData): Promise<DomainReviewState> {
  const actorId = await requireSuperadmin();
  const candidateId = Number(formData.get("candidateId"));
  const decision = formData.get("decision");
  if (!Number.isInteger(candidateId) || candidateId <= 0 || (decision !== "APPROVE" && decision !== "REJECT")) return { error: "invalidDecision" };

  try {
    await prisma.$transaction((tx) => reviewInstitutionDomain(tx, { actorId, candidateId, decision }));
    revalidatePath("/configuracion/instituciones/dominios");
    return { ok: true };
  } catch (error) {
    if (error instanceof Error && error.message === "DOMAIN_ALREADY_BOUND") return { error: "alreadyBound" };
    if (error instanceof Error && error.message === "INSTITUTION_INACTIVE") return { error: "institutionInactive" };
    if (error instanceof Error && error.message === "DOMAIN_EVIDENCE_MISSING") return { error: "evidenceMissing" };
    return { error: "saveFailed" };
  }
}

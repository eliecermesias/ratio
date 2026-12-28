"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";
import { createPlaneaIADocument } from "@/lib/planeaia/service";
import { buildPlaneaIAResourceDocument } from "@/lib/planeaia/document-service";
import { validatePlaneaIARecipient } from "@/lib/planeaia/document-policy";

function text(form: FormData, key: string) { return String(form.get(key) ?? "").trim(); }

export async function generatePlaneaIAResourceDocument(form: FormData) {
  const actorId = await requireUser();
  const context = await prisma.userActiveContext.findUnique({ where: { userId: actorId }, select: { activeInstitutionId: true } });
  const requestId = Number(text(form, "requestId"));
  if (!context || !Number.isInteger(requestId) || requestId <= 0) throw new Error("Selecciona una solicitud válida y una IES activa.");
  const recipient = validatePlaneaIARecipient({ fullName: text(form, "fullName"), roleTitle: text(form, "roleTitle"), organization: text(form, "organization"), email: text(form, "email"), address: text(form, "address") });
  if (!recipient.ok) throw new Error(recipient.message);
  const content = await buildPlaneaIAResourceDocument({ institutionId: context.activeInstitutionId, requestId, recipient: recipient.value });
  await createPlaneaIADocument({ actorId, institutionId: context.activeInstitutionId, requestId, recipient: recipient.value, documentType: text(form, "documentType") || "SOLICITUD_RECURSOS", format: text(form, "format") || "HTML_PRINTABLE", content });
  revalidatePath("/planeaia/recursos/documento");
}

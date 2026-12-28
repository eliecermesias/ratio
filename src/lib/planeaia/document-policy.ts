export type PlaneaIARequestRecipientInput = { fullName: string; roleTitle?: string | null; organization?: string | null; email?: string | null; address?: string | null };

export function validatePlaneaIARecipient(recipient: PlaneaIARequestRecipientInput) {
  if (!recipient.fullName.trim()) return { ok: false as const, field: "fullName", message: "Ingresa el nombre completo del destinatario." };
  if (recipient.email?.trim() && !/^\S+@\S+\.\S+$/.test(recipient.email.trim())) return { ok: false as const, field: "email", message: "Ingresa un correo válido o deja el campo vacío." };
  return { ok: true as const, value: { fullName: recipient.fullName.trim(), roleTitle: recipient.roleTitle?.trim() || null, organization: recipient.organization?.trim() || null, email: recipient.email?.trim() || null, address: recipient.address?.trim() || null } };
}

export function buildPlaneaIAResourceDocumentContent(input: { requestId: number; requestUpdatedAt: Date; status: string; program: string; course: string; period: string; justification: string; requester: string; items: Array<{ name: string; category: string; quantity: number; unit: string; notes?: string | null; neededFrom?: Date | null; neededUntil?: Date | null }>; recipient: PlaneaIARequestRecipientInput }) {
  return { schemaVersion: "planeaia-resource-document.v1", generatedFrom: { requestId: input.requestId, requestUpdatedAt: input.requestUpdatedAt.toISOString() }, request: { status: input.status, program: input.program, course: input.course, period: input.period, justification: input.justification, requester: input.requester, resources: input.items.map((item) => ({ name: item.name, category: item.category, quantity: item.quantity, unit: item.unit, notes: item.notes ?? null, neededFrom: item.neededFrom?.toISOString() ?? null, neededUntil: item.neededUntil?.toISOString() ?? null })) }, recipient: validatePlaneaIARecipient(input.recipient).ok ? validatePlaneaIARecipient(input.recipient).value : input.recipient };
}

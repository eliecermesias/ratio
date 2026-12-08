"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { normalizeInstitutionDomain } from "@/lib/identity/institution-domains";
import { completeCorporateFederatedOnboarding } from "@/lib/identity/federated-onboarding";

export type FederatedOnboardingState = { error?: string };

export async function chooseFederatedAccountMode(_state: FederatedOnboardingState, formData: FormData): Promise<FederatedOnboardingState> {
  const session = await auth();
  const userId = session?.user?.id ? Number(session.user.id) : null;
  const mode = formData.get("mode");
  if (!userId || (mode !== "INDIVIDUAL" && mode !== "CORPORATE")) return { error: "No pudimos validar la sesión. Inicia sesión nuevamente." };

  const user = await prisma.user.findUnique({ where: { id: userId }, include: { accounts: { select: { provider: true } } } });
  if (!user) return { error: "No encontramos tu cuenta. Inicia sesión nuevamente." };
  if (user.federatedOnboardingCompletedAt) return {};
  if (user.accountMode === "CORPORATE" && user.corporateInstitutionId) return { error: "La modalidad corporativa ya fue asignada a esta cuenta." };

  if (mode === "INDIVIDUAL") {
    await prisma.user.update({ where: { id: userId }, data: { accountMode: "INDIVIDUAL", corporateInstitutionId: null, federatedOnboardingCompletedAt: new Date() } });
    redirect("/seleccionar-ies");
  }

  const provider = user.accounts.find((account) => account.provider === "google" || account.provider === "microsoft-entra-id")?.provider;
  const domain = user.email ? normalizeInstitutionDomain(user.email) : null;
  if ((provider !== "google" && provider !== "microsoft-entra-id") || !domain) return { error: "Esta cuenta no tiene una identidad institucional verificada elegible. Puedes continuar como cuenta individual o solicitar una revisión." };

  try {
    await prisma.$transaction((tx) => completeCorporateFederatedOnboarding(tx, { userId, provider, domain }), { isolationLevel: "Serializable" });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("CORPORATE_")) return { error: "No hay una asociación institucional única y validada para esta cuenta. Puedes continuar como cuenta individual o solicitar revisión." };
    return { error: "No pudimos completar el alta corporativa. No se aplicaron cambios; inténtalo nuevamente." };
  }
  redirect("/seleccionar-ies");
}

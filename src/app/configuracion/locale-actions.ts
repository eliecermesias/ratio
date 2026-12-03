"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";

export async function changeLocaleAction(formData: FormData) {
  const locale = String(formData.get("locale") ?? "");
  if (locale !== "es-CO" && locale !== "en") return;
  const userId = await requireUser();
  await prisma.$transaction(async (tx) => {
    await tx.userPreference.upsert({ where: { userId }, create: { userId, locale }, update: { locale } });
    await tx.auditEvent.create({ data: { actorId: userId, action: "LOCALE_CHANGED", resourceType: "UserPreference", resourceId: String(userId), result: "SUCCESS", changes: { locale } } });
  });
  (await cookies()).set("RATIO_LOCALE", locale, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

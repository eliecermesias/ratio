import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { resolveLocale } from "./locale";
import { messages } from "@/messages";

export default getRequestConfig(async () => {
  const session = await auth();
  const preference = session?.user?.id
    ? await prisma.userPreference.findUnique({ where: { userId: Number(session.user.id) }, select: { locale: true } })
    : null;
  const cookieLocale = (await cookies()).get("RATIO_LOCALE")?.value;
  const locale = resolveLocale(preference?.locale, cookieLocale);
  return { locale, messages: messages[locale] };
});

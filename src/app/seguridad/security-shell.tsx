import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { prisma } from "@/lib/prisma";
import { getEffectiveInstitutionalPermissions } from "@/lib/institutional-authorization";
import { isPlatformOperator } from "@/lib/catalog/access";

export async function SecurityShell({ activePath, breadcrumbLabel = "Seguridad", children }: { activePath: string; breadcrumbLabel?: string; children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = Number(session.user.id);
  const [user, permissions, platformOperator] = await Promise.all([prisma.user.findUnique({ where: { id: userId }, select: { name: true } }), getEffectiveInstitutionalPermissions(userId), isPlatformOperator(userId)]);
  return <DashboardLayout userName={user?.name ?? session.user.name ?? "Usuario"} activePath={activePath} breadcrumbLabel={breadcrumbLabel} isAdmin={platformOperator} institutionalPermissions={[...permissions]}><div className="security-workspace-content">{children}</div></DashboardLayout>;
}

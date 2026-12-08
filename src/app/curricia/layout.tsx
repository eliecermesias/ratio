import type { ReactNode } from "react";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { auth } from "@/auth";
import { isPlatformOperator } from "@/lib/catalog/access";
import { redirect } from "next/navigation";

export default async function CurriciaLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Docente"} activePath="/curricia" isAdmin={await isPlatformOperator(Number(session.user.id))}>{children}</DashboardLayout>;
}

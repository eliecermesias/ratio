import { notFound, permanentRedirect, redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { DynamicNavigation } from "@/components/dynamic-navigation";
import { ModuleLogo } from "@/components/module-logo";
import { prisma } from "@/lib/prisma";
import { findAcademicModule } from "@/lib/academic-modules";
import { isSuperadmin } from "@/lib/catalog/access";
import { getResolvedNavigation } from "@/lib/navigation/repository";
import type { NavigationNode } from "@/lib/navigation/types";

function flattenTools(items: NavigationNode[]): NavigationNode[] {
  return items.flatMap(item => item.children.length ? flattenTools(item.children) : [item]);
}

export default async function AcademicModulePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tool?: string }> }) {
  const { slug } = await params;
  if (slug === "analytia") permanentRedirect("/modulos/impactia");
  if (slug === "curricia") permanentRedirect("/curricia");
  if (slug === "syllabia") permanentRedirect("/syllabia");
  if (slug === "planeaia") permanentRedirect("/planeaia");
  const academicModule = findAcademicModule(slug);
  if (!academicModule) notFound();

  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const [account, isAdmin] = await Promise.all([
    prisma.user.findUnique({ where: { id: Number(session.user.id) }, select: { accountMode: true, corporateInstitutionId: true } }),
    isSuperadmin(Number(session.user.id)),
  ]);
  const membership = await prisma.userInstitution.findFirst({
    where: { userId: Number(session.user.id), isActive: true, ...(account?.accountMode === "CORPORATE" ? { institutionId: account.corporateInstitutionId ?? -1 } : {}), programs: { some: { isActive: true, program: { isEnabled: true, officialStatus: "ACTIVE" } } } },
    select: { id: true },
  });
  if (!membership) redirect("/dashboard");

  const { tool } = await searchParams;
  const basePath = academicModule.route;
  const activePath = tool ? `${basePath}?tool=${tool}` : basePath;
  const topNavigation = await getResolvedNavigation({ key: `module-topbar:${academicModule.slug}`, activePath, permissions: new Set(isAdmin ? ["*"] : []) });
  const tools = flattenTools(topNavigation.items);

  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Docente"} activePath={basePath} isAdmin={isAdmin}>
    <div className="module-workspace">
      <section className="module-workspace-hero">
        <div className="module-workspace-heading">
          <ModuleLogo className="module-workspace-logo" module={academicModule} variant="display" />
          <div>
            <p className="eyebrow">Dashboard del módulo</p>
            <h1>{academicModule.name}</h1>
            <p>{academicModule.friendlyMessage}</p>
          </div>
        </div>
      </section>

      {topNavigation.unavailable ? <div className="module-navigation-empty" role="status">Las herramientas de {academicModule.name} no están disponibles temporalmente.</div> : <DynamicNavigation items={topNavigation.items} label={`Herramientas de ${academicModule.name}`} variant="topbar" />}

      <section className="module-overview-grid" aria-label={`Resumen de ${academicModule.name}`}>
        <article><span>Avance del módulo</span><strong>68%</strong><i><b style={{ width: "68%" }} /></i></article>
        <article><span>Elementos activos</span><strong>{tools.length * 6}</strong><small>En tu contexto académico</small></article>
        <article><span>Pendientes</span><strong>4</strong><small>Requieren tu atención</small></article>
        <article><span>Última actualización</span><strong className="module-metric-text">Hoy</strong><small>Todo está sincronizado</small></article>
      </section>

      <section className="module-workspace-columns">
        <article className="module-tools-panel">
          <header><div><p className="eyebrow">Accesos rápidos</p><h2>Herramientas de {academicModule.name}</h2></div><span>Vista preliminar</span></header>
          <div className="module-tools-grid">
            {tools.map((item, index) => <a href={item.href ?? basePath} key={item.key}><span>{String(index + 1).padStart(2, "0")}</span><strong>{item.label}</strong><small>{item.description ?? "Herramienta del módulo."}</small><b aria-hidden="true">→</b></a>)}
          </div>
        </article>

        <aside className="module-activity-panel">
          <p className="eyebrow">Actividad reciente</p>
          <h2>Continúa donde quedaste</h2>
          <div><span>Hoy</span><p><strong>{tools[0]?.label ?? academicModule.name}</strong><small>Vista demostrativa, sin operaciones reales.</small></p></div>
          <div><span>Ayer</span><p><strong>{tools[1]?.label ?? "Resumen"}</strong><small>Las herramientas están en preparación.</small></p></div>
          <button type="button">Ver toda la actividad</button>
        </aside>
      </section>
    </div>
  </DashboardLayout>;
}

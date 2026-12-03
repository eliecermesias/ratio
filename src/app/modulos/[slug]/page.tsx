import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { ModuleLogo } from "@/components/module-logo";
import { prisma } from "@/lib/prisma";
import { academicModules } from "@/lib/academic-modules";
import { isSuperadmin } from "@/lib/catalog/access";

const moduleWorkspaceContent = {
  curricia: {
    welcome: "Construye una visión clara y conectada de tu currículo institucional.",
    tools: [
      ["Resumen", "Consulta el estado general del diseño curricular."],
      ["Mapa curricular", "Organiza áreas, componentes y cursos del programa."],
      ["Competencias", "Administra las competencias del perfil de egreso."],
      ["Resultados de aprendizaje", "Define y relaciona los resultados esperados."],
      ["Planes de estudio", "Explora la estructura académica por periodos."],
    ],
  },
  syllabia: {
    welcome: "Transforma el currículo en experiencias de aprendizaje bien estructuradas.",
    tools: [
      ["Resumen", "Revisa el avance de tus programas analíticos."],
      ["Plan de curso", "Diseña objetivos, contenidos y metodología."],
      ["Contenidos", "Organiza las unidades y temas del curso."],
      ["Evaluación", "Relaciona actividades con resultados de aprendizaje."],
      ["Bibliografía", "Gestiona fuentes y recursos de consulta."],
    ],
  },
  planeaia: {
    welcome: "Lleva tus planes de curso al aula con sesiones organizadas y dinámicas.",
    tools: [
      ["Agenda", "Visualiza la programación académica semanal."],
      ["Sesiones", "Planea momentos, actividades y tiempos de clase."],
      ["Recursos", "Prepara materiales para cada encuentro."],
      ["Asistencia", "Consulta el seguimiento de participación."],
    ],
  },
  generaia: {
    welcome: "Convierte tus ideas en recursos educativos con el apoyo de la inteligencia artificial.",
    tools: [
      ["Generar contenido", "Crea actividades, talleres y materiales educativos."],
      ["Mis materiales", "Organiza y reutiliza tus contenidos generados."],
      ["Plantillas", "Comienza rápidamente desde formatos pedagógicos."],
      ["Historial", "Consulta y recupera generaciones anteriores."],
    ],
  },
  evalia: {
    welcome: "Evalúa el aprendizaje y acompaña el progreso de cada estudiante.",
    tools: [
      ["Calificaciones", "Registra y consulta el desempeño del curso."],
      ["Rúbricas", "Diseña criterios de evaluación transparentes."],
      ["Evaluaciones", "Crea y organiza actividades evaluativas."],
      ["Seguimiento", "Identifica avances y oportunidades de mejora."],
    ],
  },
  analytia: {
    welcome: "Convierte los datos académicos en información útil para decidir.",
    tools: [
      ["Panorama", "Explora los indicadores principales de tu institución."],
      ["Indicadores", "Configura y consulta métricas académicas."],
      ["Resultados", "Analiza el logro de resultados de aprendizaje."],
      ["Reportes", "Prepara informes para seguimiento y calidad."],
    ],
  },
} as const;

export default async function AcademicModulePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const academicModule = academicModules.find(item => item.slug === slug);
  if (!academicModule) notFound();
  const workspace = moduleWorkspaceContent[academicModule.slug];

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

  return <DashboardLayout userName={session.user.name ?? session.user.email ?? "Docente"} activePath={`/modulos/${academicModule.slug}`} isAdmin={isAdmin}>
    <div className="module-workspace">
      <section className="module-workspace-hero">
        <div className="module-workspace-heading">
          <ModuleLogo className="module-workspace-logo" module={academicModule} />
          <div>
            <p className="eyebrow">Dashboard del módulo</p>
            <h1>{academicModule.name}</h1>
            <p>{workspace.welcome}</p>
          </div>
        </div>
      </section>

      <nav className="module-tool-menu" aria-label={`Herramientas de ${academicModule.name}`}>
        {workspace.tools.map(([name], index) => <button className={index === 0 ? "active" : ""} key={name} type="button">{name}</button>)}
      </nav>

      <section className="module-overview-grid" aria-label={`Resumen de ${academicModule.name}`}>
        <article><span>Avance del módulo</span><strong>68%</strong><i><b style={{ width: "68%" }} /></i></article>
        <article><span>Elementos activos</span><strong>{workspace.tools.length * 6}</strong><small>En tu contexto académico</small></article>
        <article><span>Pendientes</span><strong>4</strong><small>Requieren tu atención</small></article>
        <article><span>Última actualización</span><strong className="module-metric-text">Hoy</strong><small>Todo está sincronizado</small></article>
      </section>

      <section className="module-workspace-columns">
        <article className="module-tools-panel">
          <header><div><p className="eyebrow">Accesos rápidos</p><h2>Herramientas de {academicModule.name}</h2></div><span>Vista preliminar</span></header>
          <div className="module-tools-grid">
            {workspace.tools.slice(1).map(([name, description], index) => <button key={name} type="button"><span>{String(index + 1).padStart(2, "0")}</span><strong>{name}</strong><small>{description}</small><b aria-hidden="true">→</b></button>)}
          </div>
        </article>

        <aside className="module-activity-panel">
          <p className="eyebrow">Actividad reciente</p>
          <h2>Continúa donde quedaste</h2>
          <div><span>Hoy</span><p><strong>{workspace.tools[1]?.[0] ?? workspace.tools[0][0]}</strong><small>Borrador actualizado correctamente.</small></p></div>
          <div><span>Ayer</span><p><strong>{workspace.tools[2]?.[0] ?? workspace.tools[0][0]}</strong><small>Se guardaron los últimos cambios.</small></p></div>
          <button type="button">Ver toda la actividad</button>
        </aside>
      </section>
    </div>
  </DashboardLayout>;
}

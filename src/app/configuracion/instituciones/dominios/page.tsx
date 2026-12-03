import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { isSuperadmin } from "@/lib/catalog/access";
import { DomainReviewQueue } from "../domain-review-queue";

export default async function InstitutionDomainReviewPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const isAdmin = await isSuperadmin(Number(session.user.id));
  if (!isAdmin) redirect("/configuracion/instituciones");

  return (
    <DashboardLayout
      userName={session.user.name ?? session.user.email ?? "Superadministrador"}
      activePath="/configuracion/instituciones/dominios"
      isAdmin
    >
      <main className="institution-page institution-wide">
        <section className="institution-card institution-card-wide">
          <p className="eyebrow">Administración global</p>
          <h1>Revisión de dominios institucionales</h1>
          <p>Revisa candidatos y evidencia antes de aprobar o rechazar una asociación de dominio.</p>
          <p><Link className="button button-secondary" href="/configuracion/instituciones/catalogo">Volver al catálogo MEN / CNA</Link></p>
          <DomainReviewQueue />
        </section>
      </main>
    </DashboardLayout>
  );
}

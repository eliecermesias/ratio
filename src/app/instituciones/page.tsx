import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { prisma } from "@/lib/prisma";
import { isSuperadmin } from "@/lib/catalog/access";
import { isCatalogProgramName } from "@/lib/catalog/program-quality";
import { AssociatedInstitutionsContext } from "./associated-institutions-context";
import { InstitutionCatalogGrid } from "./institution-catalog-grid";
import { MissingProgramRequest } from "./missing-program-request";

type InstitutionSearch = {
  q?: string;
};

export default async function InstitutionsPage({
  searchParams,
}: {
  searchParams: Promise<InstitutionSearch>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const userId = session.user.id;
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const now = new Date();
  const [institutions, memberships, context, requests, isAdmin, archivedMemberships, archivedProgramLinks] = await Promise.all([
    prisma.institution.findMany({
      where: { isEnabled: true, officialStatus: "ACTIVE" },
      orderBy: [{ officialName: "asc" }, { sniesCode: "asc" }],
      select: {
        id: true,
        sniesCode: true,
        officialName: true,
        shortName: true,
        departmentName: true,
        municipalityName: true,
        campusType: true,
        parentInstitutionId: true,
        parent: { select: { officialName: true } },
        sourceKind: true,
        localNameOverride: true,
        sector: true,
        academicCharacter: true,
        accreditations: { where: { status: "ACTIVE", startsAt: { lte: now }, expiresAt: { gte: now } }, take: 1, select: { id: true } },
      },
    }),
    prisma.userInstitution.findMany({
      where: { userId, isActive: true },
      include: { institution: { select: { id: true, sniesCode: true, officialName: true, localNameOverride: true, shortName: true, campusType: true, municipalityName: true, departmentName: true, parent: { select: { officialName: true } } } }, programs: { where: { isActive: true }, select: { programId: true } } },
    }),
    prisma.userActiveContext.findUnique({ where: { userId }, include: { activeInstitution: { select: { officialName: true } } } }),
    prisma.catalogMissingProgramRequest.findMany({ where: { createdById: userId }, orderBy: { createdAt: "desc" }, take: 10 }),
    isSuperadmin(userId),
    prisma.userInstitution.findMany({where:{userId,isActive:false},include:{institution:{select:{id:true,sniesCode:true,officialName:true,localNameOverride:true}},programs:{where:{isActive:false},include:{program:{select:{id:true,sniesCode:true,officialName:true}}}}},orderBy:{endsAt:"desc"}}),
    prisma.userProgram.findMany({where:{isActive:false,userInstitution:{userId,isActive:true}},include:{program:{select:{id:true,sniesCode:true,officialName:true}},userInstitution:{select:{institutionId:true,institution:{select:{officialName:true,localNameOverride:true}}}}},orderBy:{endsAt:"desc"}}),
  ]);

  const associatedPrograms = memberships.length ? await prisma.academicProgramCatalogEntry.findMany({
    where: { institutionId: { in: memberships.map(membership=>membership.institutionId) }, isEnabled: true, officialStatus: "ACTIVE" },
    orderBy: { officialName: "asc" },
    select: { id: true, institutionId: true, sniesCode: true, officialName: true, localNameOverride: true, academicLevel: true, modality: true, offeringLocations: { select: { departmentName: true, municipalityName: true } } },
  }) : [];
  const validAssociatedPrograms = associatedPrograms.filter(program=>isCatalogProgramName(program.localNameOverride??program.officialName,program.offeringLocations));
  const validAssociatedProgramIds = new Set(validAssociatedPrograms.map(program=>program.id));
  const linkedProgramIdsByInstitution = new Map(memberships.map(membership=>[membership.institutionId,membership.programs.map(link=>link.programId).filter(id=>validAssociatedProgramIds.has(id))]));
  const linkedPrograms = new Set([...linkedProgramIdsByInstitution.values()].flat());
  const associatedProgramsByInstitution = new Map<string,typeof validAssociatedPrograms>();
  for(const program of validAssociatedPrograms)associatedProgramsByInstitution.set(program.institutionId,[...(associatedProgramsByInstitution.get(program.institutionId)??[]),program]);

  return (
    <DashboardLayout userName={session.user.name ?? session.user.email ?? "Docente"} activePath="/instituciones" isAdmin={isAdmin}>
      <div className="institution-workspace">
        <header className="institution-page-heading">
          <div>
            <p className="eyebrow">Espacio docente</p>
            <h1>Instituciones</h1>
            <p>Busca tu institución y marca las IES y programas en los que trabajas.</p>
          </div>
          <div className="institution-count"><strong>{institutions.length}</strong><span>IES activas</span></div>
        </header>

        {isAdmin && (
          <section className="catalog-sync-banner">
            <div><span className="catalog-sync-icon">↻</span><div><strong>Catálogo oficial MEN / SNIES</strong><p>Sincroniza instituciones, programas y datos de acreditación institucional reportados en la fuente oficial.</p></div></div>
            <Link className="button button-primary" href="/admin/instituciones">Gestión y sincronización MEN / CNA</Link>
          </section>
        )}

        <AssociatedInstitutionsContext
        institutions={memberships.map(membership=>({
            institutionId: membership.institutionId,
            officialName: membership.institution.localNameOverride??membership.institution.officialName,
            shortName: membership.institution.shortName,
            sniesCode: membership.institution.sniesCode,
            campusType: membership.institution.campusType,
            parentName: membership.institution.parent?.officialName??null,
            municipalityName: membership.institution.municipalityName,
            departmentName: membership.institution.departmentName,
            programs:associatedProgramsByInstitution.get(membership.institutionId)??[],
          }))}
          activeInstitutionId={context?.activeInstitutionId??null}
          catalogInstitutionIds={[...new Set([...institutions.map(institution=>institution.id),...memberships.map(membership=>membership.institutionId)])]}
          initiallySelectedProgramIds={[...linkedPrograms]}
          archivedInstitutions={archivedMemberships.map(membership=>({institutionId:membership.institutionId,officialName:membership.institution.localNameOverride??membership.institution.officialName,sniesCode:membership.institution.sniesCode,programs:membership.programs.map(link=>({id:link.program.id,officialName:link.program.officialName,sniesCode:link.program.sniesCode}))}))}
          archivedPrograms={archivedProgramLinks.map(link=>({institutionId:link.userInstitution.institutionId,institutionName:link.userInstitution.institution.localNameOverride??link.userInstitution.institution.officialName,id:link.program.id,officialName:link.program.officialName,sniesCode:link.program.sniesCode}))}
        />

        <InstitutionCatalogGrid
            institutions={institutions.map(institution => ({
              id: institution.id,
              sniesCode: institution.sniesCode,
              officialName: institution.officialName,
              shortName: institution.shortName,
              localNameOverride: institution.localNameOverride,
              parentInstitutionId: institution.parentInstitutionId,
              parentName: institution.parent?.officialName ?? null,
              campusType: institution.campusType,
              departmentName: institution.departmentName,
              municipalityName: institution.municipalityName,
              sourceKind: institution.sourceKind,
              academicCharacter: institution.academicCharacter,
              accredited: institution.accreditations.length > 0,
              programIds: linkedProgramIdsByInstitution.get(institution.id)??[],
            }))}
            initiallySelectedInstitutions={memberships.map(membership => membership.institutionId)}
            initiallySelectedPrograms={linkedPrograms.size ? [...linkedPrograms] : []}
            initialQuery={query}
            activeInstitutionId={context?.activeInstitutionId??null}
        />

        <MissingProgramRequest institutions={memberships.map(membership=>({id:membership.institutionId,name:membership.institution.localNameOverride??membership.institution.officialName}))} />

        {requests.length > 0 && <section className="request-history-panel"><h2>Mis solicitudes recientes</h2>{requests.map((request) => <p key={request.id}>{request.programName}<span>{request.status.replace("_", " ")}</span></p>)}</section>}
      </div>
    </DashboardLayout>
  );
}

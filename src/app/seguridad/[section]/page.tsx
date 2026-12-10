import { notFound, redirect } from "next/navigation";
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import type { AuditResult } from "@/generated/prisma/client";
import { requireUser } from "@/lib/catalog/access";
import { isPlatformOperator } from "@/lib/catalog/access";
import { getEffectiveInstitutionalPermissions } from "@/lib/institutional-authorization";
import { prisma } from "@/lib/prisma";
import { listSecurityPermissions } from "@/lib/security-governance";
import {
  assignSecurityProfileAction,
  revokeSecurityProfileAction,
} from "../actions";
import { SecurityShell } from "../security-shell";
import { SecurityProfilePicker } from "../security-profile-picker";
import { ProfileManagement } from "../profile-management";
import { ResponsibilityManagement } from "../responsibility-management";
import {
  SecurityUserPagination,
  SecurityUserSearch,
} from "../security-user-search";

const sections = {
  usuarios: [
    "Usuarios",
    "Consulta y administra usuarios dentro de tu alcance.",
    "security.users.read",
  ],
  perfiles: [
    "Perfiles",
    "Catálogo global de perfiles y responsabilidades para todas las IES.",
    "security.profiles.read",
  ],
  responsabilidades: [
    "Responsabilidades",
    "Define capacidades institucionales y sus permisos.",
    "security.responsibilities.read",
  ],
  permisos: [
    "Permisos",
    "Consulta el catálogo de acciones disponibles por módulo.",
    "security.responsibilities.read",
  ],
  asignaciones: [
    "Asignaciones",
    "Gestiona vigencia, alcance y estado de perfiles.",
    "security.profiles.read",
  ],
  facultades: [
    "Facultades",
    "Clasifica los programas de la IES para aplicar el alcance del decano.",
    "security.responsibilities.read",
  ],
  auditoria: [
    "Auditoría",
    "Consulta decisiones y cambios del módulo de Seguridad.",
    "security.audit.read",
  ],
} as const;

export default async function SecuritySectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ q?: string; page?: string; pageSize?: string; status?: string; programId?: string; actorId?: string }>;
}) {
  const { section } = await params;
  const { q, page, pageSize, status, programId, actorId } = await searchParams;
  const item = sections[section as keyof typeof sections];
  if (!item) notFound();
  const userId = await requireUser();
  const [permissions, platformOperator] = await Promise.all([
    getEffectiveInstitutionalPermissions(userId),
    isPlatformOperator(userId),
  ]);
  const canView = platformOperator || permissions.has(item[2]);
  const canManage =
    platformOperator ||
    permissions.has("security.profiles.manage") ||
    permissions.has("security.users.manage");
  return (
    <SecurityShell activePath={`/seguridad/${section}`} breadcrumbLabel={item[0]}>
      <section
        className="security-page"
        aria-labelledby="security-section-title"
      >
        <p className="eyebrow">Seguridad</p>
        <h1 id="security-section-title">{item[0]}</h1>
        <p>{item[1]}</p>
        {canView ? (
          await renderSecuritySection(
            section,
            userId,
            q?.trim() ?? "",
            Number(page) || 1,
            [10, 15, 20, 0].includes(Number(pageSize)) ? Number(pageSize) : 10,
            canManage,
            { status: status ?? "", programId: Number(programId) || 0, actorId: Number(actorId) || 0 },
          )
        ) : (
          <div className="security-panel security-placeholder-panel">
            <div className="security-placeholder-icon" aria-hidden="true">
              !
            </div>
            <h2>Acceso administrativo pendiente</h2>
            <p>
              Tu cuenta puede consultar Mi acceso, pero todavía no tiene la
              responsabilidad necesaria para esta sección.
            </p>
            <span className="status-pill">Solo consulta</span>
          </div>
        )}
      </section>
    </SecurityShell>
  );
}

async function renderSecuritySection(
  section: string,
  userId: number,
  searchTerm = "",
  requestedPage = 1,
  pageSize = 10,
  canManage = false,
  filters: { status: string; programId: number; actorId: number } = { status: "", programId: 0, actorId: 0 },
) {
  const { status: statusFilter, programId, actorId } = filters;
  const context = await prisma.userActiveContext.findUnique({
    where: { userId },
    select: {
      activeInstitutionId: true,
      activeInstitution: { select: { officialName: true } },
    },
  });
  if (!context)
    return (
      <div className="security-panel security-placeholder-panel">
        <ShieldPlaceholder title="Selecciona una IES activa" />
      </div>
    );
  if (section === "perfiles") {
    const [profiles, responsibilities] = await Promise.all([
      prisma.securityProfile.findMany({
        where: {
          OR: [
            { institutionId: context.activeInstitutionId },
            { institutionId: null },
          ],
        },
        orderBy: { name: "asc" },
        include: {
          responsibilities: {
            select: { responsibilityId: true, responsibility: { select: { code: true, name: true } } },
          },
        },
      }),
      prisma.institutionalResponsibility.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, code: true, name: true },
      }),
    ]);
    return <ProfileManagement institutionId={context.activeInstitutionId} canManage={canManage} responsibilities={responsibilities} profiles={profiles.map((profile) => ({ id: profile.id, code: profile.code, name: profile.name, description: profile.description, type: profile.type, status: profile.status, responsibilityIds: profile.responsibilities.map((item) => item.responsibilityId), responsibilityNames: profile.responsibilities.map((item) => item.responsibility.name) }))} />;
  }
  if (section === "responsabilidades") {
    const [responsibilities, permissions] = await Promise.all([
      prisma.institutionalResponsibility.findMany({ orderBy: { name: "asc" }, select: { id: true, code: true, name: true, description: true, isActive: true, permissionLinks: { select: { permissionId: true } } } }),
      listSecurityPermissions(),
    ]);
    return (
      <ResponsibilityManagement institutionId={context.activeInstitutionId} canManage={canManage} responsibilities={responsibilities.map((item) => ({ ...item, permissionIds: item.permissionLinks.map((link) => link.permissionId) }))} permissions={permissions} />
    );
  }
  if (section === "permisos") {
    const permissions = await listSecurityPermissions();
    return <div className="security-panel"><h2>Catálogo de permisos</h2><div className="security-admin-list">{permissions.map((permission) => <article key={permission.id}><strong>{permission.code}</strong><span>{permission.description}</span></article>)}</div></div>;
  }
  if (section === "facultades") {
    redirect("/configuracion/facultades");
  }
  if (section === "usuarios") {
    const userWhere = {
      institutionId: context.activeInstitutionId,
      isActive: true,
      isArchived: false,
      user: searchTerm
        ? {
            OR: [
              { name: { contains: searchTerm, mode: "insensitive" as const } },
              { email: { contains: searchTerm, mode: "insensitive" as const } },
            ],
          }
        : undefined,
    };
    const totalUsers = await prisma.userInstitution.count({ where: userWhere });
    const totalPages =
      pageSize > 0 ? Math.max(1, Math.ceil(totalUsers / pageSize)) : 1;
    const currentPage = Math.min(Math.max(requestedPage, 1), totalPages);
    const [users, profiles] = await Promise.all([
      prisma.userInstitution.findMany({
        where: userWhere,
        ...(pageSize > 0
          ? { skip: (currentPage - 1) * pageSize, take: pageSize }
          : {}),
        orderBy: { user: { name: "asc" } },
        select: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              globalRoles: { select: { role: { select: { code: true } } } },
              securityProfileAssignments: {
                where: {
                  institutionId: context.activeInstitutionId,
                  status: "ACTIVE",
                  profile: { status: "ACTIVE" },
                },
                orderBy: { profile: { name: "asc" } },
                select: {
                  id: true,
                  scopeType: true,
                  scopeId: true,
                  profile: {
                    select: {
                      id: true,
                      name: true,
                      responsibilities: {
                        select: {
                          responsibility: {
                            select: { code: true, name: true },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          role: true,
        },
      }),
      prisma.securityProfile.findMany({
        where: {
          OR: [
            { institutionId: context.activeInstitutionId },
            { institutionId: null },
          ],
          type: "INSTITUTIONAL",
          status: "ACTIVE",
        },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          responsibilities: {
            select: { responsibility: { select: { code: true } } },
          },
        },
      }),
    ]);
    return (
      <div className="security-panel security-users-panel">
        <div className="security-panel-heading">
          <div>
            <h2>Usuarios de {context.activeInstitution.officialName}</h2>
            <p className="security-table-hint">
              Asigna o revoca perfiles directamente desde cada fila. Un usuario
              puede tener perfil docente y solo un perfil adicional no docente.
            </p>
          </div>
          <span className="status-pill">{users.length} usuarios</span>
        </div>
        <SecurityUserSearch initialValue={searchTerm} pageSize={pageSize} />
        <div className="security-table-wrap">
          <table className="security-editable-table">
            <caption>Gestión de usuarios y perfiles</caption>
            <thead>
              <tr>
                <th>Estado</th>
                <th>Usuario</th>
                <th>Correo</th>
                <th>Rol base</th>
                <th>Perfiles activos</th>
                <th>Asignar perfil</th>
              </tr>
            </thead>
            <tbody>
              {users.map((membership) => {
                const activeNonTeaching =
                  membership.user.securityProfileAssignments.filter(
                    (assignment) =>
                      assignment.profile.responsibilities.some(
                        (item) => item.responsibility.code !== "DOCENTE",
                      ),
                  );
                return (
                  <tr key={membership.user.id}>
                    <td data-label="Estado">
                      {membership.user.securityProfileAssignments.length ? (
                        <CheckCircleIcon
                          className="security-row-status is-configured"
                          aria-label="Configurado"
                          title="Configurado"
                        />
                      ) : (
                        <ExclamationTriangleIcon
                          className="security-row-status is-pending"
                          aria-label="Pendiente de configurar"
                          title="Pendiente de configurar"
                        />
                      )}
                    </td>
                    <td data-label="Usuario">
                      <strong>{membership.user.name || "Sin nombre"}</strong>
                    </td>
                    <td data-label="Correo">
                      {membership.user.email || "Sin correo"}
                    </td>
                    <td data-label="Rol base">
                      <span className="status-pill">
                        {membership.user.globalRoles.some(
                          (item) => item.role.code === "SUPERADMIN",
                        )
                          ? "No aplica"
                          : membership.role}
                      </span>
                    </td>
                    <td data-label="Perfiles activos">
                      <div className="security-profile-chips">
                        {membership.user.securityProfileAssignments.length ? (
                          membership.user.securityProfileAssignments.map(
                            (assignment) => (
                              <span
                                className="security-profile-chip"
                                key={assignment.id}
                              >
                                {assignment.profile.name}
                                {assignment.profile.responsibilities.some(
                                  (item) =>
                                    item.responsibility.code !== "DOCENTE",
                                )
                                  ? " · cargo"
                                  : " · docente"}
                                <form action={revokeSecurityProfileAction}>
                                  <input
                                    type="hidden"
                                    name="assignmentId"
                                    value={assignment.id}
                                  />
                                  <button
                                    className="security-chip-action"
                                    title={`Revocar ${assignment.profile.name}`}
                                    aria-label={`Revocar ${assignment.profile.name}`}
                                  >
                                    ×
                                  </button>
                                </form>
                              </span>
                            ),
                          )
                        ) : (
                          <span className="security-muted">Sin perfiles</span>
                        )}
                      </div>
                    </td>
                    <td data-label="Asignar perfil">
                  <SecurityProfilePicker
                        institutionId={context.activeInstitutionId}
                        userId={membership.user.id}
                        profiles={profiles.map((profile) => ({
                          id: profile.id,
                          name: profile.name,
                          nonTeaching: profile.responsibilities.some(
                            (item) => item.responsibility.code !== "DOCENTE",
                          ),
                        }))}
                        currentProfileIds={membership.user.securityProfileAssignments.map(
                          (assignment) => assignment.profile.id,
                        )}
                        hasActiveNonTeaching={activeNonTeaching.length > 0}
                        disabled={!canManage || membership.user.id === userId}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <SecurityUserPagination
          query={searchTerm}
          pageSize={pageSize}
          page={currentPage}
          total={totalUsers}
          totalPages={totalPages}
        />
      </div>
    );
  }
  if (section === "asignaciones") {
    const [profiles, users, assignments, faculties, programs] = await Promise.all([
      prisma.securityProfile.findMany({
        where: {
          OR: [
            { institutionId: context.activeInstitutionId },
            { institutionId: null },
          ],
          type: "INSTITUTIONAL",
          status: "ACTIVE",
        },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.userInstitution.findMany({
        where: {
          institutionId: context.activeInstitutionId,
          isActive: true,
          isArchived: false,
          userId: { not: userId },
        },
        orderBy: { user: { name: "asc" } },
        select: { userId: true, user: { select: { name: true, email: true } } },
      }),
      prisma.userSecurityProfileAssignment.findMany({
        where: {
          institutionId: context.activeInstitutionId,
          ...(statusFilter === "ACTIVE" || statusFilter === "REVOKED" ? { status: statusFilter } : {}),
          ...(statusFilter === "CURRENT" ? { endsAt: { gte: new Date() } } : {}),
          ...(statusFilter === "EXPIRED" ? { endsAt: { lt: new Date() } } : {}),
          ...(programId > 0 ? { scopeType: "PROGRAM", scopeId: programId } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          status: true,
          user: { select: { name: true, email: true } },
          profile: { select: { name: true } },
        },
      }),
      prisma.academicFaculty.findMany({
        where: { institutionId: context.activeInstitutionId, isEnabled: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, code: true },
      }),
      prisma.academicProgramCatalogEntry.findMany({
        where: { institutionId: context.activeInstitutionId, isEnabled: true, officialStatus: "ACTIVE" },
        orderBy: { officialName: "asc" },
        select: { id: true, officialName: true, localNameOverride: true, modality: true },
      }),
    ]);
    return (
      <div className="security-admin-grid">
        <div className="security-panel">
          <h2>Asignar perfil</h2>
          <form className="security-filter-bar" method="get">
            <label>Estado / vigencia<select name="status" defaultValue={statusFilter}><option value="">Todos</option><option value="ACTIVE">Activas</option><option value="REVOKED">Revocadas</option><option value="CURRENT">Vigentes</option><option value="EXPIRED">Vencidas</option></select></label>
            <label>Programa<select name="programId" defaultValue={programId || ""}><option value="">Todos los alcances</option><option value="0">Institución</option>{programs.map((program) => <option value={program.id} key={program.id}>{program.localNameOverride ?? program.officialName} · {program.modality}</option>)}</select></label>
            <button className="button button-secondary button-small" type="submit">Filtrar</button>
          </form>
          <form className="security-form" action={assignSecurityProfileAction}>
            <input
              type="hidden"
              name="institutionId"
              value={context.activeInstitutionId}
            />
            <label>
              Usuario
              <select name="userId" required>
                <option value="">Selecciona un usuario</option>
                {users.map((item) => (
                  <option value={item.userId} key={item.userId}>
                    {item.user.name || item.user.email}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Perfil
              <select name="profileId" required>
                <option value="">Selecciona un perfil</option>
                {profiles.map((profile) => (
                  <option value={profile.id} key={profile.id}>
                    {profile.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Alcance
              <select name="scopeType" defaultValue="INSTITUTION">
                <option value="INSTITUTION">Institución</option>
                <option value="FACULTY">Facultad</option>
                <option value="PROGRAM">Programa</option>
                <option value="COURSE">Curso</option>
              </select>
            </label>
            <label>
              Facultad o programa
              <select name="scopeId" defaultValue="">
                <option value="">Sin alcance específico</option>
                {faculties.map((faculty) => <option value={faculty.id} key={`faculty-${faculty.id}`}>Facultad · {faculty.name}</option>)}
                {programs.map((program) => <option value={program.id} key={`program-${program.id}`}>Programa · {program.localNameOverride ?? program.officialName} · {program.modality}</option>)}
              </select>
            </label>
            <button className="button" type="submit" disabled={!canManage}>
              Asignar perfil
            </button>
            {!canManage && <p className="security-form-hint" role="status">Solo consulta: necesitas security.profiles.manage para asignar.</p>}
          </form>
        </div>
        <div className="security-panel">
          <h2>Asignaciones recientes</h2>
          <div className="security-admin-list">
            {assignments.map((assignment) => (
              <article key={assignment.id}>
                <strong>{assignment.profile.name}</strong>
                <span>
                  {assignment.user.name || assignment.user.email} ·{" "}
                  {assignment.status}
                </span>
                {assignment.status === "ACTIVE" && (
                  <form action={revokeSecurityProfileAction}>
                    <input
                      type="hidden"
                      name="assignmentId"
                      value={assignment.id}
                    />
                    <button
                      className="button button-secondary button-small"
                      type="submit"
                      disabled={!canManage}
                    >
                      Revocar
                    </button>
                  </form>
                )}
              </article>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (section === "auditoria") {
    const [auditActors, auditPrograms] = await Promise.all([
      prisma.user.findMany({ where: { auditEvents: { some: { institutionId: context.activeInstitutionId } } }, distinct: ["id"], orderBy: { name: "asc" }, select: { id: true, name: true, email: true } }),
      prisma.academicProgramCatalogEntry.findMany({ where: { institutionId: context.activeInstitutionId, isEnabled: true, officialStatus: "ACTIVE" }, orderBy: { officialName: "asc" }, select: { id: true, officialName: true } }),
    ]);
    const auditWhere = {
      institutionId: context.activeInstitutionId,
      resourceType: { in: ["SecurityProfile", "UserSecurityProfileAssignment", "ResponsibilityAssignment"] },
      ...(statusFilter === "SUCCESS" || statusFilter === "DENIED" || statusFilter === "FAILURE" ? { result: statusFilter as AuditResult } : {}),
      ...(actorId > 0 ? { actorId } : {}),
      ...(programId > 0 ? { changes: { path: ["programId"], equals: programId } } : {}),
    };
    const totalEvents = await prisma.auditEvent.count({ where: auditWhere });
    const auditPageSize = pageSize > 0 ? pageSize : 20;
    const totalPages = Math.max(1, Math.ceil(totalEvents / auditPageSize));
    const currentPage = Math.min(Math.max(requestedPage, 1), totalPages);
    const events = await prisma.auditEvent.findMany({
      where: auditWhere,
      orderBy: { occurredAt: "desc" },
      skip: (currentPage - 1) * auditPageSize,
      take: auditPageSize,
      select: {
        id: true,
        action: true,
        result: true,
        occurredAt: true,
        actor: { select: { name: true, email: true } },
        resourceType: true,
        changes: true,
        institution: { select: { officialName: true } },
      },
    });
    return (
      <div className="security-panel">
        <h2>Actividad reciente</h2>
        <form className="security-filter-bar" method="get">
          <label>Resultado<select name="status" defaultValue={statusFilter}><option value="">Todos</option><option value="SUCCESS">Exitoso</option><option value="DENIED">Denegado</option><option value="FAILURE">Fallido</option></select></label>
          <label>Actor<select name="actorId" defaultValue={actorId || ""}><option value="">Todos</option>{auditActors.map((actor) => <option key={actor.id} value={actor.id}>{actor.name || actor.email}</option>)}</select></label>
          <label>Programa<select name="programId" defaultValue={programId || ""}><option value="">Todos</option>{auditPrograms.map((program) => <option key={program.id} value={program.id}>{program.officialName}</option>)}</select></label>
          <button className="button button-secondary button-small" type="submit">Filtrar</button>
        </form>
        <div className="security-admin-list">
          {events.map((event) => (
            <article key={event.id}>
              <strong>{event.action}</strong>
              <span>
                {event.actor?.name || event.actor?.email || "Sistema"} ·{" "}
                {event.result} · {event.occurredAt.toLocaleString("es-CO")}
              </span>
              <small>{event.resourceType}</small>
              <small>{event.institution?.officialName ?? "Sin IES"} · alcance registrado</small>
            </article>
          ))}
        </div>
        <div className="security-user-controls security-user-controls-bottom">
          <span className="security-result-count">{totalEvents} eventos</span>
          {totalPages > 1 && <nav className="security-pagination" aria-label="Paginación de auditoría"><a className="button button-secondary button-small" aria-disabled={currentPage <= 1} href={`/seguridad/auditoria?status=${statusFilter}&actorId=${actorId || ""}&programId=${programId || ""}&page=${Math.max(1, currentPage - 1)}`}>Anterior</a><span>Página {currentPage} de {totalPages}</span><a className="button button-secondary button-small" aria-disabled={currentPage >= totalPages} href={`/seguridad/auditoria?status=${statusFilter}&actorId=${actorId || ""}&programId=${programId || ""}&page=${Math.min(totalPages, currentPage + 1)}`}>Siguiente</a></nav>}
        </div>
      </div>
    );
  }
  return (
    <div className="security-panel security-placeholder-panel">
      <ShieldPlaceholder title={`Gestiona ${section}`} />
    </div>
  );
}

function ShieldPlaceholder({ title }: { title: string }) {
  return (
    <>
      <div className="security-placeholder-icon" aria-hidden="true">
        ⌁
      </div>
      <h2>{title}</h2>
      <p>
        Las acciones se mostrarán de acuerdo con tus capacidades efectivas,
        institución y alcance.
      </p>
      <span className="status-pill">
        Solo consulta si no tienes una responsabilidad de gestión
      </span>
    </>
  );
}

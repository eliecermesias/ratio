import { notFound } from "next/navigation";
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { requireUser } from "@/lib/catalog/access";
import { isPlatformOperator } from "@/lib/catalog/access";
import { getEffectiveInstitutionalPermissions } from "@/lib/institutional-authorization";
import { prisma } from "@/lib/prisma";
import {
  assignSecurityProfileAction,
  createSecurityProfileAction,
  revokeSecurityProfileAction,
} from "../actions";
import { SecurityShell } from "../security-shell";
import { SecurityProfilePicker } from "../security-profile-picker";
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
    "Agrupa responsabilidades para una IES o para la plataforma.",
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
  searchParams: Promise<{ q?: string; page?: string; pageSize?: string }>;
}) {
  const { section } = await params;
  const { q, page, pageSize } = await searchParams;
  const item = sections[section as keyof typeof sections];
  if (!item) notFound();
  const userId = await requireUser();
  const [permissions, platformOperator] = await Promise.all([
    getEffectiveInstitutionalPermissions(userId),
    isPlatformOperator(userId),
  ]);
  const canView = platformOperator || permissions.has(item[2]);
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
) {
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
          status: "ACTIVE",
        },
        orderBy: { name: "asc" },
        include: {
          responsibilities: {
            include: { responsibility: { select: { name: true } } },
          },
        },
      }),
      prisma.institutionalResponsibility.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
    ]);
    return (
      <div className="security-admin-grid">
        <div className="security-panel">
          <h2>Perfiles vigentes</h2>
          <div className="security-admin-list">
            {profiles.map((profile) => (
              <article key={profile.id}>
                <strong>{profile.name}</strong>
                <span>
                  {profile.type === "PLATFORM" ? "Plataforma" : "Institucional"}{" "}
                  ·{" "}
                  {profile.responsibilities
                    .map((item) => item.responsibility.name)
                    .join(", ") || "Sin responsabilidades"}
                </span>
              </article>
            ))}
          </div>
        </div>
        <div className="security-panel">
          <h2>Crear perfil institucional</h2>
          <form className="security-form" action={createSecurityProfileAction}>
            <input
              type="hidden"
              name="institutionId"
              value={context.activeInstitutionId}
            />
            <label>
              Código
              <input name="code" required placeholder="COORDINACION_FACULTAD" />
            </label>
            <label>
              Nombre
              <input name="name" required />
            </label>
            <label>
              Descripción
              <textarea name="description" rows={3} />
            </label>
            <fieldset>
              <legend>Responsabilidades</legend>
              {responsibilities.map((responsibility) => (
                <label className="security-check" key={responsibility.id}>
                  <input
                    type="checkbox"
                    name="responsibilityId"
                    value={responsibility.id}
                  />
                  {responsibility.name}
                </label>
              ))}
            </fieldset>
            <button className="button" type="submit">
              Crear perfil
            </button>
          </form>
        </div>
      </div>
    );
  }
  if (section === "responsabilidades" || section === "permisos") {
    const responsibilities = await prisma.institutionalResponsibility.findMany({
      orderBy: { name: "asc" },
      include: {
        permissionLinks: {
          include: {
            permission: { select: { code: true, description: true } },
          },
        },
      },
    });
    return (
      <div className="security-panel">
        <h2>
          {section === "permisos"
            ? "Permisos por responsabilidad"
            : "Catálogo de responsabilidades"}
        </h2>
        <div className="security-admin-list">
          {responsibilities.map((responsibility) => (
            <article key={responsibility.id}>
              <strong>{responsibility.name}</strong>
              <span>{responsibility.description}</span>
              <small>
                {responsibility.permissionLinks
                  .map((item) => item.permission.code)
                  .join(" · ") || "Sin permisos asociados"}
              </small>
            </article>
          ))}
        </div>
      </div>
    );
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
    const [profiles, users, assignments] = await Promise.all([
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
        where: { institutionId: context.activeInstitutionId },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          status: true,
          user: { select: { name: true, email: true } },
          profile: { select: { name: true } },
        },
      }),
    ]);
    return (
      <div className="security-admin-grid">
        <div className="security-panel">
          <h2>Asignar perfil</h2>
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
                <option value="PROGRAM">Programa</option>
                <option value="COURSE">Curso</option>
              </select>
            </label>
            <button className="button" type="submit">
              Asignar perfil
            </button>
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
    const events = await prisma.auditEvent.findMany({
      where: {
        institutionId: context.activeInstitutionId,
        resourceType: {
          in: [
            "SecurityProfile",
            "UserSecurityProfileAssignment",
            "ResponsibilityAssignment",
          ],
        },
      },
      orderBy: { occurredAt: "desc" },
      take: 50,
      select: {
        id: true,
        action: true,
        result: true,
        occurredAt: true,
        actor: { select: { name: true, email: true } },
        resourceType: true,
      },
    });
    return (
      <div className="security-panel">
        <h2>Actividad reciente</h2>
        <div className="security-admin-list">
          {events.map((event) => (
            <article key={event.id}>
              <strong>{event.action}</strong>
              <span>
                {event.actor?.name || event.actor?.email || "Sistema"} ·{" "}
                {event.result} · {event.occurredAt.toLocaleString("es-CO")}
              </span>
              <small>{event.resourceType}</small>
            </article>
          ))}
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

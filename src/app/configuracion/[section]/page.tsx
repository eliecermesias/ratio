import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardLayout } from "@/app/dashboard/dashboard";
import { isSuperadmin } from "@/lib/catalog/access";
import { prisma } from "@/lib/prisma";
import { SecuritySettings } from "../security-settings";
import { MoodleSettings } from "../moodle-settings";
import { LanguageSettings } from "../language-settings";
import { getLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { AiProviderCatalog } from "../ai-provider-catalog";
import { copilotPreviewIsEnabled } from "@/lib/ai/copilot-chat-preview";
import { AccessibilitySettings, NotificationSettings, ProfileSettings } from "../personal-settings";
import {
  configurationSection,
  configurationSectionSlugs,
} from "@/lib/settings/navigation";

export function generateStaticParams() {
  return configurationSectionSlugs.map((section) => ({ section }));
}

export default async function ConfigurationSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ copilot?: string; institution?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth");
  const { section: slug } = await params;
  const section = configurationSection(slug);
  if (!section) notFound();
  if (slug === "instituciones") redirect("/instituciones");
  const navigation = await getTranslations("Navigation");
  const configuration = await getTranslations("Configuration");
  const translationKey = { perfil: "profile", preferencias: "preferences", instituciones: "institutions", notificaciones: "notifications", accesibilidad: "accessibility", "cuenta-seguridad": "security", "servicios-ia": "ai", "moodle-integraciones": "moodle" } as const;
  const isAdmin = await isSuperadmin(Number(session.user.id));
  let securitySettings: { methods: string[]; hasLocalPassword: boolean; mfaEnabled: boolean } | undefined;
  let moodleSettings: { institutionName?: string; selectedInstitutionId?: number; unavailable?: boolean; instances: Array<{ id: number; name: string; canonicalUrl: string; academicScope: string; status: string; connectionStatus?: string }> } | undefined;
  let moodleInstitutions: Array<{ id: number; officialName: string }> = [];
  let aiProviders: Array<{ kind: string; displayName: string; enabled: boolean; supportedAuthMethods: string[]; implemented: boolean }> | undefined;
  let aiConnections: Array<{ id: number; status: string; providerKind: string; displayName: string; authMethod: string }> | undefined;
  let aiSelection: { defaultConnectionId: number | null; fallbackConnectionId: number | null } | undefined;
  let profileData: { name: string; email: string; emailVerified: boolean; accountMode: "INDIVIDUAL" | "CORPORATE"; createdAt: string; signInMethods: string[]; institutions: string[]; phone: string; cvlacUrl: string; profession: string; knowledgeAreas: string[]; availableKnowledgeAreas: string[] } | undefined;
  let personalPreferences: { highContrast: boolean; reducedMotion: boolean; density: "COMFORTABLE" | "COMPACT"; colorScheme: "SYSTEM" | "LIGHT" | "DARK"; notifications: { academic: boolean; email: boolean; digest: boolean } } = { highContrast: false, reducedMotion: false, density: "COMFORTABLE", colorScheme: "SYSTEM", notifications: { academic: true, email: true, digest: false } };
  if (["perfil", "notificaciones", "accesibilidad"].includes(slug)) {
    const user = await prisma.user.findUnique({ where: { id: Number(session.user.id) }, select: { name: true, preferences: { select: { highContrast: true, reducedMotion: true, density: true, colorScheme: true, notificationPreferences: true } } } });
    const notifications = user?.preferences?.notificationPreferences;
    personalPreferences = {
      highContrast: user?.preferences?.highContrast ?? false,
      reducedMotion: user?.preferences?.reducedMotion ?? false,
      density: user?.preferences?.density === "COMPACT" ? "COMPACT" : "COMFORTABLE",
      colorScheme: user?.preferences?.colorScheme ?? "SYSTEM",
      notifications: {
        academic: typeof notifications === "object" && notifications !== null && "academic" in notifications ? Boolean(notifications.academic) : true,
        email: typeof notifications === "object" && notifications !== null && "email" in notifications ? Boolean(notifications.email) : true,
        digest: typeof notifications === "object" && notifications !== null && "digest" in notifications ? Boolean(notifications.digest) : false,
      },
    };
  }
  if (slug === "perfil") {
    const user = await prisma.user.findUnique({ where: { id: Number(session.user.id) }, select: { name: true, email: true, emailVerified: true, passwordHash: true, accountMode: true, corporateInstitutionId: true, authSessions: { orderBy: { createdAt: "asc" }, take: 1, select: { createdAt: true } }, accounts: { select: { provider: true } }, profile: { select: { phone: true, cvlacUrl: true, profession: true, knowledgeAreas: true } }, institutionMemberships: { where: { isActive: true, isArchived: false, institution: { isEnabled: true, officialStatus: "ACTIVE" } }, select: { institutionId: true, institution: { select: { officialName: true } } } }, corporateInstitution: { select: { officialName: true, isEnabled: true, officialStatus: true } } } });
    const catalogAreas = await prisma.academicProgramCatalogEntry.findMany({ where: { cineBroadField: { not: null }, officialStatus: "ACTIVE" }, distinct: ["cineBroadField"], orderBy: { cineBroadField: "asc" }, select: { cineBroadField: true } });
    const availableKnowledgeAreas = catalogAreas.flatMap(({ cineBroadField }) => cineBroadField ? [cineBroadField] : []);
    const associated = user?.institutionMemberships.map(({ institution }) => institution.officialName) ?? [];
    if (user?.accountMode === "CORPORATE" && user.corporateInstitution?.isEnabled && user.corporateInstitution.officialStatus === "ACTIVE" && !associated.includes(user.corporateInstitution.officialName)) associated.push(user.corporateInstitution.officialName);
    profileData = { name: user?.name ?? session.user.name ?? "", email: user?.email ?? session.user.email ?? "", emailVerified: Boolean(user?.emailVerified), accountMode: user?.accountMode ?? "INDIVIDUAL", createdAt: user?.authSessions[0]?.createdAt.toISOString() ?? "", signInMethods: [...(user?.passwordHash ? ["local"] : []), ...(user?.accounts.map((account) => account.provider) ?? [])], institutions: associated, phone: user?.profile?.phone ?? "", cvlacUrl: user?.profile?.cvlacUrl ?? "", profession: user?.profile?.profession ?? "", knowledgeAreas: user?.profile?.knowledgeAreas ?? [], availableKnowledgeAreas };
  }
  const copilotMessageKeys = new Set(["connected", "consent_blocked", "license_missing", "invalid_auth", "preview_disabled", "recent_auth_required", "not_authorized", "connection_failed"]);
  const requestedCopilotStatus = (await searchParams).copilot;
  const copilotStatus = requestedCopilotStatus && copilotMessageKeys.has(requestedCopilotStatus)
    ? ({ consent_blocked: "copilotConsentBlocked", license_missing: "copilotLicenseMissing", invalid_auth: "copilotInvalidAuth", preview_disabled: "copilotPreviewDisabledResult", recent_auth_required: "copilotRecentAuthRequired", not_authorized: "copilotNotAuthorized", connection_failed: "copilotConnectionFailed", connected: "copilotConnected" } as const)[requestedCopilotStatus as "connected" | "consent_blocked" | "license_missing" | "invalid_auth" | "preview_disabled" | "recent_auth_required" | "not_authorized" | "connection_failed"]
    : undefined;
  const copilotPreviewEnabled = copilotPreviewIsEnabled();
  const locale = await getLocale();
  if (slug === "cuenta-seguridad") {
    const user = await prisma.user.findUnique({ where: { id: Number(session.user.id) }, select: { passwordHash: true, accounts: { select: { provider: true } }, mfaFactor: { select: { status: true } } } });
    securitySettings = {
      methods: [...(user?.passwordHash ? ["local"] : []), ...(user?.accounts.map((account) => account.provider) ?? [])],
      hasLocalPassword: Boolean(user?.passwordHash),
      mfaEnabled: user?.mfaFactor?.status === "ENABLED",
    };
  }
  if (slug === "moodle-integraciones") {
    const user = await prisma.user.findUnique({ where: { id: Number(session.user.id) }, select: { accountMode: true, corporateInstitutionId: true, activeContext: { select: { activeInstitutionId: true } }, institutionMemberships: { where: { isActive: true, isArchived: false, institution: { isEnabled: true, officialStatus: "ACTIVE" } }, orderBy: { institution: { officialName: "asc" } }, select: { institutionId: true, institution: { select: { officialName: true } } } }, corporateInstitution: { select: { id: true, officialName: true, isEnabled: true, officialStatus: true } } } });
    moodleInstitutions = (user?.institutionMemberships ?? []).filter((membership) => user?.accountMode !== "CORPORATE" || membership.institutionId === user?.corporateInstitutionId).map(({ institutionId: id, institution }) => ({ id, officialName: institution.officialName }));
    if (user?.accountMode === "CORPORATE" && user.corporateInstitution?.isEnabled && user.corporateInstitution.officialStatus === "ACTIVE" && !moodleInstitutions.some(({ id }) => id === user.corporateInstitutionId)) moodleInstitutions.push({ id: user.corporateInstitution.id, officialName: user.corporateInstitution.officialName });
    const rawInstitutionId = (await searchParams).institution;
    const requestedInstitutionId = rawInstitutionId ? Number(rawInstitutionId) : null;
    const selectedInstitution = moodleInstitutions.find(({ id }) => id === requestedInstitutionId) ?? moodleInstitutions.find(({ id }) => id === user?.activeContext?.activeInstitutionId) ?? moodleInstitutions[0];
    if (selectedInstitution) {
      const instances = await prisma.moodleInstance.findMany({ where: { institutionId: selectedInstitution.id, status: "ENABLED" }, orderBy: { name: "asc" }, select: { id: true, name: true, canonicalUrl: true, academicScope: true, status: true, connections: { where: { userId: Number(session.user.id), revokedAt: null }, select: { status: true }, take: 1 } } });
      moodleSettings = { institutionName: selectedInstitution.officialName, selectedInstitutionId: selectedInstitution.id, instances: instances.map(({ connections, ...instance }) => ({ ...instance, connectionStatus: connections[0]?.status })) };
    } else moodleSettings = { unavailable: true, instances: [] };
  }
  if (slug === "servicios-ia") {
    const definitions = await prisma.aiProviderDefinition.findMany({ orderBy: { displayName: "asc" }, select: { kind: true, displayName: true, enabled: true, supportedAuthMethods: true, capabilities: true } });
    aiProviders = definitions.map(({ capabilities, ...provider }) => ({ ...provider, implemented: Boolean(capabilities && typeof capabilities === "object" && "implemented" in capabilities && capabilities.implemented === true) }));
    const userAi = await prisma.user.findUnique({
      where: { id: Number(session.user.id) },
      select: {
        defaultAiConnectionId: true,
        fallbackAiConnectionId: true,
        aiConnections: { select: { id: true, status: true, authMethod: true, providerDefinition: { select: { kind: true, displayName: true } } } },
      },
    });
    aiSelection = { defaultConnectionId: userAi?.defaultAiConnectionId ?? null, fallbackConnectionId: userAi?.fallbackAiConnectionId ?? null };
    aiConnections = (userAi?.aiConnections ?? []).map(({ providerDefinition, ...connection }) => ({ ...connection, providerKind: providerDefinition.kind, displayName: providerDefinition.displayName }));
  }

  return (
    <DashboardLayout
      userName={session.user.name ?? session.user.email ?? "Docente"}
      activePath={`/configuracion/${section.slug}`}
      isAdmin={isAdmin}
    >
      <section className="settings-index settings-section-page">
        <header className="settings-index-heading">
          <h1>{navigation(translationKey[section.slug])}</h1>
        </header>
        {slug === "cuenta-seguridad" && securitySettings ? (
          <SecuritySettings {...securitySettings} />
        ) : slug === "perfil" && profileData ? (
          <ProfileSettings profile={profileData} />
        ) : slug === "notificaciones" ? (
          <NotificationSettings preferences={personalPreferences.notifications} />
        ) : slug === "accesibilidad" ? (
          <AccessibilitySettings preferences={personalPreferences} />
        ) : slug === "preferencias" && locale ? (
          <LanguageSettings locale={locale} />
        ) : slug === "moodle-integraciones" && moodleSettings ? (
          <MoodleSettings {...moodleSettings} canManage={isAdmin} institutions={moodleInstitutions} />
        ) : slug === "servicios-ia" && aiProviders ? (
          <AiProviderCatalog providers={aiProviders} isAdmin={isAdmin} connections={aiConnections} selection={aiSelection} copilotPreviewEnabled={copilotPreviewEnabled} copilotStatus={copilotStatus} />
        ) : section.availability === "planned" ? (
          <div className="settings-availability" role="status">
            <strong>{configuration("plannedIntegration")}</strong>
            <p>{configuration("plannedIntegrationDescription")}</p>
          </div>
        ) : (
          <div className="settings-availability" role="status">
            <strong>{configuration("sectionAvailable")}</strong>
            <p>{configuration("sectionAvailableDescription")}</p>
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}

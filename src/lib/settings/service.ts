export const SUPPORTED_LOCALES = ["es-CO", "en"] as const;
export const SUPPORTED_TIMEZONES = ["America/Bogota", "UTC"] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export type SettingsDatabase = {
  user: {
    updateMany(args: unknown): Promise<{ count: number }>;
  };
  userInstitution: {
    findFirst(args: unknown): Promise<{ institutionId: number } | null>;
  };
  userPreference: {
    upsert(args: unknown): Promise<unknown>;
  };
  auditEvent: {
    create(args: unknown): Promise<unknown>;
  };
};

export class SettingsValidationError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.code = code;
    this.name = "SettingsValidationError";
  }
}

function requireUserId(userId: number) {
  if (!userId) throw new SettingsValidationError("AUTH_REQUIRED");
}

async function audit(
  database: SettingsDatabase,
  userId: number,
  action: string,
  changes: Record<string, unknown>,
) {
  await database.auditEvent.create({
    data: {
      actorId: userId,
      action,
      resourceType: "UserPreference",
      resourceId: String(userId),
      result: "SUCCESS",
      changes,
    },
  });
}

export async function updateOwnProfile(
  database: SettingsDatabase,
  userId: number,
  input: { name: string },
) {
  requireUserId(userId);
  const name = input.name.trim();
  if (name.length < 2 || name.length > 80) {
    throw new SettingsValidationError("PROFILE_NAME_INVALID");
  }
  const result = await database.user.updateMany({
    where: { id: userId },
    data: { name },
  });
  if (result.count !== 1) throw new SettingsValidationError("USER_NOT_FOUND");
  await audit(database, userId, "PROFILE_UPDATED", { nameChanged: true });
}

export async function updateOwnPreferences(
  database: SettingsDatabase,
  userId: number,
  input: {
    locale: string;
    timezone: string;
    preferredInstitutionId?: number | null;
  },
) {
  requireUserId(userId);
  if (!SUPPORTED_LOCALES.includes(input.locale as SupportedLocale)) {
    throw new SettingsValidationError("LOCALE_INVALID");
  }
  if (!SUPPORTED_TIMEZONES.includes(input.timezone as never)) {
    throw new SettingsValidationError("TIMEZONE_INVALID");
  }

  const preferredInstitutionId = input.preferredInstitutionId || null;
  if (preferredInstitutionId) {
    const membership = await database.userInstitution.findFirst({
      where: { userId, institutionId: preferredInstitutionId, isActive: true },
      select: { institutionId: true },
    });
    if (!membership) {
      throw new SettingsValidationError("PREFERRED_INSTITUTION_FORBIDDEN");
    }
  }

  const data = {
    locale: input.locale,
    timezone: input.timezone,
    preferredInstitutionId,
  };
  await database.userPreference.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
  await audit(database, userId, "PREFERENCES_UPDATED", {
    locale: input.locale,
    timezone: input.timezone,
    preferredInstitutionId,
  });
}

export async function updateOwnNotifications(
  database: SettingsDatabase,
  userId: number,
  input: { academic: boolean; email: boolean; digest: boolean },
) {
  requireUserId(userId);
  const notificationPreferences = {
    academic: Boolean(input.academic),
    email: Boolean(input.email),
    digest: Boolean(input.digest),
    security: true,
    compliance: true,
  };
  await database.userPreference.upsert({
    where: { userId },
    create: { userId, notificationPreferences },
    update: { notificationPreferences },
  });
  await audit(database, userId, "NOTIFICATIONS_UPDATED", {
    academic: notificationPreferences.academic,
    email: notificationPreferences.email,
    digest: notificationPreferences.digest,
  });
}

export async function updateOwnAccessibility(
  database: SettingsDatabase,
  userId: number,
  input: {
    highContrast: boolean;
    reducedMotion: boolean;
    density: string;
  },
) {
  requireUserId(userId);
  if (input.density !== "COMFORTABLE" && input.density !== "COMPACT") {
    throw new SettingsValidationError("DENSITY_INVALID");
  }
  const data = {
    highContrast: Boolean(input.highContrast),
    reducedMotion: Boolean(input.reducedMotion),
    density: input.density,
  };
  await database.userPreference.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });
  await audit(database, userId, "ACCESSIBILITY_UPDATED", data);
}

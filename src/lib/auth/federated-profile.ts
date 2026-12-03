export function hasVerifiedFederatedEmail(provider: string | undefined, profile: unknown) {
  if (provider !== "google" && provider !== "microsoft-entra-id") return true;
  if (!profile || typeof profile !== "object") return false;
  const claims = profile as { email?: unknown; email_verified?: unknown };
  return typeof claims.email === "string" && claims.email.includes("@") && claims.email_verified === true;
}

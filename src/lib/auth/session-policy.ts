import type { JWT } from "next-auth/jwt";

export const SESSION_IDLE_TIMEOUT_SECONDS = 30 * 60;

export function bindSessionTokenToBuild(
  token: JWT,
  isSignIn: boolean,
  currentBuildId: string | undefined,
): JWT | null {
  if (!currentBuildId) {
    return null;
  }

  if (isSignIn) {
    return { ...token, sessionBuildId: currentBuildId };
  }

  return token.sessionBuildId === currentBuildId ? token : null;
}

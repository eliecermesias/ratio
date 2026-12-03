import type { Session } from "next-auth";
import type { JWT } from "next-auth/jwt";

export function addUserIdToSession(session: Session, token: JWT): Session {
  if (session.user && token.sub) {
    session.user.id = token.sub;
    session.user.authSessionId = token.authSessionId ?? "";
  }

  return session;
}

import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import { randomUUID } from "node:crypto";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import type { Adapter } from "next-auth/adapters";

import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { addUserIdToSession } from "@/lib/auth/session";
import { hasVerifiedFederatedEmail } from "@/lib/auth/federated-profile";
import { identityAccountForStorage } from "@/lib/auth/identity-account";
import {
  bindSessionTokenToBuild,
  SESSION_IDLE_TIMEOUT_SECONDS,
} from "@/lib/auth/session-policy";

const prismaAdapter = PrismaAdapter(prisma);
const authAdapter: Adapter = {
  ...prismaAdapter,
  async createUser(user) {
    const created = await prismaAdapter.createUser!(user);
    return { ...created, id: String(created.id) };
  },
  async getUser(id) {
    const user = await prismaAdapter.getUser!(Number(id) as unknown as string);
    return user ? { ...user, id: String(user.id) } : null;
  },
  async getUserByAccount(account) {
    const user = await prismaAdapter.getUserByAccount!(account);
    return user ? { ...user, id: String(user.id) } : null;
  },
  async updateUser(user) {
    const updated = await prismaAdapter.updateUser!({ ...user, id: Number(user.id) as unknown as string });
    return { ...updated, id: String(updated.id) };
  },
  async linkAccount(account) {
    await prismaAdapter.linkAccount?.({ ...identityAccountForStorage(account), userId: Number(account.userId) as unknown as string });
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: authAdapter,
  pages: {
    signIn: "/auth",
  },
  session: {
    strategy: "jwt",
    maxAge: SESSION_IDLE_TIMEOUT_SECONDS,
  },
  callbacks: {
    async signIn({ account, profile, user }) {
      if (!hasVerifiedFederatedEmail(account?.provider, profile)) return false;
      if (user?.id) {
        const storedUser = await prisma.user.findUnique({ where: { id: Number(user.id) }, select: { deactivatedAt: true } });
        if (storedUser?.deactivatedAt) return false;
      }
      if (account?.providerAccountId && account.provider) {
        const linkedAccount = await prisma.account.findUnique({ where: { provider_providerAccountId: { provider: account.provider, providerAccountId: account.providerAccountId } }, select: { user: { select: { deactivatedAt: true } } } });
        if (linkedAccount?.user.deactivatedAt) return false;
      }
      return true;
    },
    async jwt({ token, user }) {
      const bound = bindSessionTokenToBuild(
        token,
        Boolean(user),
        process.env.SESSION_BUILD_ID,
      );
      if (!bound || !token.sub) return null;
      const now = new Date();
      if (user) {
        const authSessionId = randomUUID();
        await prisma.userAuthSession.create({ data: { sessionId: authSessionId, userId: Number(token.sub), expiresAt: new Date(now.getTime() + SESSION_IDLE_TIMEOUT_SECONDS * 1000) } });
        return { ...bound, authSessionId };
      }
      if (!token.authSessionId) return null;
      const active = await prisma.userAuthSession.findFirst({ where: { sessionId: token.authSessionId, userId: Number(token.sub), revokedAt: null, expiresAt: { gt: now } }, select: { id: true } });
      if (!active) return null;
      await prisma.userAuthSession.updateMany({ where: { id: active.id, lastActivityAt: { lt: new Date(now.getTime() - 60_000) } }, data: { lastActivityAt: now, expiresAt: new Date(now.getTime() + SESSION_IDLE_TIMEOUT_SECONDS * 1000) } });
      return bound;
    },
    session({ session, token }) {
      return addUserIdToSession(session, token);
    },
  },
  events: {
    async signOut(message) {
      if ("token" in message && message.token?.authSessionId) {
        await prisma.userAuthSession.updateMany({ where: { sessionId: message.token.authSessionId, revokedAt: null }, data: { revokedAt: new Date() } });
      }
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Correo electrónico", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const email =
          typeof credentials.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials.password === "string" ? credentials.password : "";

        if (!email || password.length < 8 || password.length > 128) {
          return null;
        }

          const user = await prisma.user.findUnique({ where: { email } });

        if (!user?.passwordHash || user.deactivatedAt || !verifyPassword(password, user.passwordHash)) {
          return null;
        }

        return {
          id: String(user.id),
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
    ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET
      ? [GitHub({ allowDangerousEmailAccountLinking: false })]
      : []),
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
      ? [Google({ allowDangerousEmailAccountLinking: false })]
      : []),
    ...(process.env.AUTH_MICROSOFT_ENTRA_ID_ID && process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET
      ? [MicrosoftEntraID({ allowDangerousEmailAccountLinking: false })]
      : []),
  ],
});

import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";

import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { addUserIdToSession } from "@/lib/auth/session";
import {
  bindSessionTokenToBuild,
  SESSION_IDLE_TIMEOUT_SECONDS,
} from "@/lib/auth/session-policy";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  pages: {
    signIn: "/auth",
  },
  session: {
    strategy: "jwt",
    maxAge: SESSION_IDLE_TIMEOUT_SECONDS,
  },
  callbacks: {
    jwt({ token, user }) {
      return bindSessionTokenToBuild(
        token,
        Boolean(user),
        process.env.SESSION_BUILD_ID,
      );
    },
    session({ session, token }) {
      return addUserIdToSession(session, token);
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

        if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
    GitHub,
  ],
});

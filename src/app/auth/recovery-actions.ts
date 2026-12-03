"use server";

import { createHash, randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { sendTransactionalMail } from "@/lib/catalog/outbox";
import { consumePasswordRecoveryToken } from "@/lib/auth/password-recovery";

export type RecoveryState = { message?: string; error?: string };
const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const uniformMessage = "Si existe una cuenta elegible para ese correo, enviaremos instrucciones para recuperar el acceso.";

export async function requestPasswordRecovery(_state: RecoveryState, formData: FormData): Promise<RecoveryState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { message: uniformMessage };
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, passwordHash: true } });
  if (!user?.passwordHash || !user.email) return { message: uniformMessage };
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = digest(rawToken);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await prisma.$transaction(async (tx) => {
    await tx.passwordRecoveryToken.updateMany({ where: { userId: user.id, consumedAt: null }, data: { consumedAt: new Date() } });
    await tx.passwordRecoveryToken.create({ data: { userId: user.id, tokenHash, expiresAt } });
    await tx.auditEvent.create({ data: { actorId: user.id, action: "PASSWORD_RECOVERY_REQUESTED", resourceType: "User", resourceId: String(user.id), result: "SUCCESS", changes: { expiresInMinutes: 30 } } });
  });
  try {
    const baseUrl = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    await sendTransactionalMail({ to: user.email, subject: "Recupera tu acceso a RATIO", text: `Usa este enlace dentro de los próximos 30 minutos para crear una contraseña nueva: ${new URL(`/auth/reset-password?token=${encodeURIComponent(rawToken)}`, baseUrl).toString()}` });
  } catch {
    // La respuesta pública no revela si la cuenta existe ni detalles del servicio de correo.
  }
  return { message: uniformMessage };
}

export async function resetLocalPassword(_state: RecoveryState, formData: FormData): Promise<RecoveryState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  if (password.length < 8 || password.length > 128) return { error: "La contraseña debe tener entre 8 y 128 caracteres." };
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return { error: "El enlace no es válido o ya venció. Solicita uno nuevo." };
  const tokenHash = digest(token);
  const now = new Date();
  const result = await prisma.$transaction((tx) => consumePasswordRecoveryToken(tx, { tokenHash, passwordHash: hashPassword(password), now }));
  if (!result) return { error: "El enlace no es válido o ya venció. Solicita uno nuevo." };
  redirect("/auth?recovered=1");
}

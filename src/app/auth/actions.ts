"use server";

import { AuthError } from "next-auth";

import { signIn } from "@/auth";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export type AuthFormState = {
  error?: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function authErrorMessage(error: AuthError) {
  if (error.type === "CredentialsSignin") {
    return "El correo o la contraseña no son correctos.";
  }

  return "No pudimos iniciar la sesión. Inténtalo nuevamente.";
}

function registrationErrorMessage(error: unknown) {
  const code = typeof error === "object" && error !== null
    ? "code" in error
      ? String(error.code)
      : "errorCode" in error
        ? String(error.errorCode)
        : ""
    : "";
  const message = error instanceof Error ? error.message : "";

  if (code === "P1001" || message.includes("P1001")) {
    return "La base de datos no está disponible. Inicia PostgreSQL e inténtalo nuevamente.";
  }

  if (
    code === "P2021" ||
    code === "P2022" ||
    message.includes("P2021") ||
    message.includes("P2022")
  ) {
    return "La base de datos aún no está preparada. Ejecuta las migraciones de Prisma.";
  }

  return "No pudimos crear la cuenta. Inténtalo nuevamente.";
}

export async function loginAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = field(formData, "email").toLowerCase();
  const password = field(formData, "password");

  if (!emailPattern.test(email) || password.length < 8) {
    return { error: "Ingresa un correo válido y una contraseña de al menos 8 caracteres." };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: "/seleccionar-ies" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: authErrorMessage(error) };
    }
    throw error;
  }

  return {};
}

export async function registerAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = field(formData, "name");
  const email = field(formData, "email").toLowerCase();
  const password = field(formData, "password");
  const confirmation = field(formData, "passwordConfirmation");

  if (name.length < 2 || name.length > 80) {
    return { error: "Escribe un nombre válido de 2 a 80 caracteres." };
  }

  if (!emailPattern.test(email)) {
    return { error: "Escribe un correo electrónico válido." };
  }

  if (password.length < 8 || password.length > 128) {
    return { error: "La contraseña debe tener entre 8 y 128 caracteres." };
  }

  if (password !== confirmation) {
    return { error: "Las contraseñas no coinciden." };
  }

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      return { error: "Ya existe una cuenta asociada a este correo." };
    }

    await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: hashPassword(password),
        federatedOnboardingCompletedAt: new Date(),
      },
    });
  } catch (error) {
    console.error("Error al registrar el usuario:", error);
    return { error: registrationErrorMessage(error) };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: "/seleccionar-ies" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: authErrorMessage(error) };
    }
    throw error;
  }

  return {};
}

export async function githubLoginAction() {
  await signIn("github", { redirectTo: "/seleccionar-ies" });
}

export async function googleLoginAction() {
  await signIn("google", { redirectTo: "/auth/federated/onboarding" });
}

export async function microsoftLoginAction() {
  await signIn("microsoft-entra-id", { redirectTo: "/auth/federated/onboarding" });
}

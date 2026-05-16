"use server";

import { cookies } from "next/headers";

import { z } from "zod";

import { AUTH_COOKIE_NAME, createAdminSessionValue } from "@/lib/auth-session";
import { verifyAdminCredentials } from "@/services/admin-auth-service";

const loginSchema = z.object({
  email: z
    .string({ message: "Email wajib diisi." })
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  password: z
    .string({ message: "Password wajib diisi." })
    .min(1, "Password wajib diisi."),
});

export type LoginActionState = {
  success: boolean;
  errorMessage?: string;
  email?: string;
};

export async function loginAdminAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const parsedPayload = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data login tidak valid.",
      email: formData.get("email")?.toString() || "",
    };
  }

  const verificationResult = await verifyAdminCredentials(parsedPayload.data);

  if (!verificationResult.success || !verificationResult.userId || !verificationResult.role) {
    return {
      success: false,
      errorMessage: verificationResult.errorMessage ?? "Login gagal. Silakan coba lagi.",
      email: parsedPayload.data.email,
    };
  }

  const cookieStore = await cookies();

  cookieStore.set(
    AUTH_COOKIE_NAME,
    createAdminSessionValue({
      userId: verificationResult.userId,
      role: verificationResult.role,
    }),
    {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
    },
  );

  return { success: true };
}

export async function logoutAdminAction() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
}
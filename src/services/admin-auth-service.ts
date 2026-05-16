import { timingSafeEqual, scryptSync } from "node:crypto";

import { UserRole } from "@prisma/client";

import { ALLOWED_ADMIN_ROLES, hasAllowedRole } from "@/lib/auth-session";
import prisma from "@/lib/prisma";

type VerifyAdminCredentialsInput = {
  email: string;
  password: string;
};

type VerifyAdminCredentialsResult = {
  success: boolean;
  userId?: string;
  role?: UserRole;
  photoUrl?: string | null;
  errorMessage?: string;
};

function verifyPassword(password: string, storedPasswordHash: string): boolean {
  const [salt, originalHash] = storedPasswordHash.split(":");

  if (!salt || !originalHash) {
    return false;
  }

  const originalHashBuffer = Buffer.from(originalHash, "hex");
  const derivedHashBuffer = scryptSync(password, salt, 64);

  if (originalHashBuffer.length !== derivedHashBuffer.length) {
    return false;
  }

  return timingSafeEqual(originalHashBuffer, derivedHashBuffer);
}

export async function verifyAdminCredentials(
  input: VerifyAdminCredentialsInput,
): Promise<VerifyAdminCredentialsResult> {
  let adminUser: {
    id: string;
    role: UserRole;
    isActive: boolean;
    passwordHash: string;
    photoUrl: string | null;
  } | null;

  try {
    adminUser = await prisma.user.findUnique({
      where: {
        email: input.email,
      },
      select: {
        id: true,
        role: true,
        isActive: true,
        passwordHash: true,
        photoUrl: true, // Menambahkan photoUrl ke select
      },
    });
  } catch {
    return {
      success: false,
      errorMessage: "Koneksi database bermasalah. Silakan cek konfigurasi dan coba lagi.",
    };
  }

  if (!adminUser) {
    return {
      success: false,
      errorMessage: "Email atau password tidak sesuai.",
    };
  }

  if (!hasAllowedRole(adminUser.role, ALLOWED_ADMIN_ROLES) || !adminUser.isActive) {
    return {
      success: false,
      errorMessage: "Akun admin tidak memiliki akses login.",
    };
  }

  const isPasswordValid = verifyPassword(input.password, adminUser.passwordHash);

  if (!isPasswordValid) {
    return {
      success: false,
      errorMessage: "Email atau password tidak sesuai.",
    };
  }

  return {
    success: true,
    userId: adminUser.id,
    role: adminUser.role,
    photoUrl: adminUser.photoUrl,
  };
}
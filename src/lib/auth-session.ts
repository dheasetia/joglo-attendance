import { cookies } from "next/headers";
import prisma from "./prisma";
import {
  AUTH_COOKIE_NAME,
  AdminSession,
  parseAdminSessionValue,
} from "./auth-utils";

export {
  AUTH_COOKIE_NAME,
  ALLOWED_ADMIN_ROLES,
  KIOSK_ALLOWED_ROLES,
  hasAllowedRole,
  createAdminSessionValue,
  parseAdminSessionValue,
} from "./auth-utils";
export type { AdminSession } from "./auth-utils";

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const sessionValue = cookieStore.get(AUTH_COOKIE_NAME)?.value;

  if (!sessionValue) {
    return null;
  }

  const baseSession = parseAdminSessionValue(sessionValue);
  if (!baseSession) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: baseSession.userId },
      select: { id: true, role: true, name: true, photoUrl: true },
    });

    if (!user) return null;

    return {
      userId: user.id,
      role: user.role,
      name: user.name,
      photoUrl: user.photoUrl,
    };
  } catch {
    // Fallback if DB is down but cookie is valid
    return {
      userId: baseSession.userId,
      role: baseSession.role,
      name: null,
      photoUrl: null,
    };
  }
}

export async function isLoggedInAdmin(): Promise<boolean> {
  const session = await getAdminSession();

  return Boolean(session);
}

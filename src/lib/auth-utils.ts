import { UserRole } from "@prisma/client";

export const AUTH_COOKIE_NAME = "admin_session";

export const ALLOWED_ADMIN_ROLES: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.LEADER];
export const KIOSK_ALLOWED_ROLES: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.ADMIN];

export type AdminSession = {
  userId: string;
  role: UserRole;
  name: string | null;
  photoUrl: string | null;
};

export function hasAllowedRole(role: UserRole, allowedRoles: UserRole[]): boolean {
  return allowedRoles.includes(role);
}

export function createAdminSessionValue(session: { userId: string; role: UserRole }): string {
  return JSON.stringify(session);
}

export function parseAdminSessionValue(sessionValue: string): { userId: string; role: UserRole } | null {
  try {
    const parsedValue = JSON.parse(sessionValue) as { userId: string; role: UserRole };

    if (!parsedValue.userId || !parsedValue.role) {
      return null;
    }

    if (!hasAllowedRole(parsedValue.role, ALLOWED_ADMIN_ROLES)) {
      return null;
    }

    return {
      userId: parsedValue.userId,
      role: parsedValue.role,
    };
  } catch {
    return null;
  }
}

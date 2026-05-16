import { NextResponse, type NextRequest } from "next/server";

import {
  AUTH_COOKIE_NAME,
  KIOSK_ALLOWED_ROLES,
  hasAllowedRole,
  parseAdminSessionValue,
} from "@/lib/auth-utils";

function redirectToLogin(request: NextRequest) {
  const loginUrl = new URL("/login", request.url);
  return NextResponse.redirect(loginUrl);
}

function redirectToDashboard(request: NextRequest) {
  const dashboardUrl = new URL("/dashboard", request.url);
  return NextResponse.redirect(dashboardUrl);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isKioskRfidAttendanceRoute = pathname.startsWith("/kiosk/rfid-attendance");

  const sessionValue = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (!sessionValue) {
    return redirectToLogin(request);
  }

  const session = parseAdminSessionValue(sessionValue);

  if (!session) {
    return redirectToLogin(request);
  }

  if (isKioskRfidAttendanceRoute && !hasAllowedRole(session.role, KIOSK_ALLOWED_ROLES)) {
    return redirectToDashboard(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/master/:path*", "/absensi/:path*", "/kiosk/rfid-attendance/:path*"],
};
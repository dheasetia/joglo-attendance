import { NextResponse } from "next/server";
import { z } from "zod";

import { KIOSK_ALLOWED_ROLES, getAdminSession, hasAllowedRole } from "@/lib/auth-session";
import { processRfidScan } from "@/services/attendance-service";

const requestBodySchema = z.object({
  uid: z.string().trim().min(1, "UID wajib diisi."),
});

export async function POST(request: Request): Promise<NextResponse> {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json(
      {
        success: false,
        message: "Unauthorized: silakan login sebagai admin terlebih dahulu.",
      },
      { status: 401 },
    );
  }

  const isAllowedRole = hasAllowedRole(session.role, KIOSK_ALLOWED_ROLES);

  if (!isAllowedRole) {
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden: hanya SUPER_ADMIN atau ADMIN yang dapat mengakses endpoint ini.",
      },
      { status: 403 },
    );
  }

  let requestBody: unknown;

  try {
    requestBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Body JSON tidak valid.",
      },
      { status: 400 },
    );
  }

  const parsedRequestBody = requestBodySchema.safeParse(requestBody);

  if (!parsedRequestBody.success) {
    return NextResponse.json(
      {
        success: false,
        message: parsedRequestBody.error.issues[0]?.message ?? "UID wajib diisi.",
      },
      { status: 400 },
    );
  }

  const result = await processRfidScan(parsedRequestBody.data.uid, session.userId);

  return NextResponse.json({
    success: result.success,
    result: result.result,
    message: result.message,
    employeeName: result.employeeName,
    employeePhotoUrl: result.employeePhotoUrl,
    departmentName: result.departmentName,
    attendanceGroupName: result.attendanceGroupName,
    attendanceStatus: result.attendanceStatus,
    checkType: result.checkType,
    lateMinutes: result.lateMinutes,
    scannedAt: result.scannedAt,
  });
}

import { AttendanceLogResultType } from "@prisma/client";
import { redirect } from "next/navigation";

import { KIOSK_ALLOWED_ROLES, getAdminSession, hasAllowedRole } from "@/lib/auth-session";
import prisma from "@/lib/prisma";

import { KioskRfidAttendanceClient } from "./kiosk-rfid-attendance-client";

type KioskTodayLogItem = {
  id: string;
  scannedAt: string;
  uid: string;
  employeeName: string | null;
  result: AttendanceLogResultType;
  message: string | null;
};

function getTodayRange(): { start: Date; end: Date } {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

async function getTodayLatestScanLogs(): Promise<KioskTodayLogItem[]> {
  const todayRange = getTodayRange();

  const logs = await prisma.attendanceLog.findMany({
    where: {
      scannedAt: {
        gte: todayRange.start,
        lte: todayRange.end,
      },
    },
    orderBy: {
      scannedAt: "desc",
    },
    take: 10,
    select: {
      id: true,
      scannedAt: true,
      uidInput: true,
      resultType: true,
      message: true,
      employee: {
        select: {
          fullName: true,
        },
      },
    },
  });

  return logs.map((log) => ({
    id: log.id,
    scannedAt: log.scannedAt.toISOString(),
    uid: log.uidInput,
    employeeName: log.employee?.fullName ?? null,
    result: log.resultType,
    message: log.message,
  }));
}

export const dynamic = "force-dynamic";

export default async function KioskRfidAttendancePage() {
  const adminSession = await getAdminSession();

  if (!adminSession) {
    redirect("/login");
  }

  const isAllowedRole = hasAllowedRole(adminSession.role, KIOSK_ALLOWED_ROLES);

  if (!isAllowedRole) {
    redirect("/dashboard");
  }

  const todayLatestLogs = await getTodayLatestScanLogs();

  return <KioskRfidAttendanceClient initialLogs={todayLatestLogs} />;
}

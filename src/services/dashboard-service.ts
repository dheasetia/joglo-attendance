import { AttendanceStatus, EmploymentStatus, RfidCardStatus } from "@prisma/client";

import prisma from "@/lib/prisma";

export type DashboardStats = {
  activeEmployees: number;
  activeDepartments: number;
  activeAttendanceGroups: number;
  activeRfidCards: number;
  presentToday: number;
  lateToday: number;
  notCheckedInToday: number;
};

function getTodayDateRange(): { startOfToday: Date; startOfTomorrow: Date } {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  return { startOfToday, startOfTomorrow };
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const { startOfToday, startOfTomorrow } = getTodayDateRange();

  const [
    activeEmployees,
    activeDepartments,
    activeAttendanceGroups,
    activeRfidCards,
    presentToday,
    lateToday,
  ] = await Promise.all([
    prisma.employee.count({
      where: {
        isActive: true,
        employmentStatus: EmploymentStatus.ACTIVE,
      },
    }),
    prisma.department.count({
      where: {
        isActive: true,
      },
    }),
    prisma.attendanceGroup.count({
      where: {
        isActive: true,
      },
    }),
    prisma.rfidCard.count({
      where: {
        status: RfidCardStatus.ACTIVE,
      },
    }),
    prisma.attendance.count({
      where: {
        attendanceDate: {
          gte: startOfToday,
          lt: startOfTomorrow,
        },
        status: {
          in: [AttendanceStatus.PRESENT, AttendanceStatus.LATE],
        },
      },
    }),
    prisma.attendance.count({
      where: {
        attendanceDate: {
          gte: startOfToday,
          lt: startOfTomorrow,
        },
        OR: [{ status: AttendanceStatus.LATE }, { isLate: true }],
      },
    }),
  ]);

  return {
    activeEmployees,
    activeDepartments,
    activeAttendanceGroups,
    activeRfidCards,
    presentToday,
    lateToday,
    notCheckedInToday: Math.max(activeEmployees - presentToday, 0),
  };
}
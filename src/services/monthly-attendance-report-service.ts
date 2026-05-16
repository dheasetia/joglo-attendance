import { AttendanceStatus, EmploymentStatus, LeaveType, Prisma } from "@prisma/client";

import prisma from "@/lib/prisma";

export type MonthlyAttendanceReportFilters = {
  month: number;
  year: number;
  departmentId?: string;
  attendanceGroupId?: string;
};

export type MonthlyAttendanceReportItem = {
  employeeId: string;
  attendanceGroupId: string;
  employeeName: string;
  departmentName: string;
  attendanceGroupName: string;
  totalRequiredSessions: number;
  present: number;
  late: number;
  totalLateMinutes: number;
  izin: number;
  sakit: number;
  cuti: number;
  alfa: number;
};

function getMonthDateRange(month: number, year: number): { start: Date; end: Date } {
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  return { start, end };
}

function formatDateKey(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function setTimeOnDate(baseDate: Date, timeValue: string): Date {
  const [hourRaw = "0", minuteRaw = "0"] = timeValue.split(":");
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  const date = new Date(baseDate);

  date.setHours(hour, minute, 0, 0);

  return date;
}

function calculateLateMinutes(attendanceDate: Date, checkInAt: Date | null, scheduledCheckInTime: string): number {
  if (!checkInAt) {
    return 0;
  }

  const scheduledCheckInDate = setTimeOnDate(attendanceDate, scheduledCheckInTime);
  const diffInMilliseconds = checkInAt.getTime() - scheduledCheckInDate.getTime();

  if (diffInMilliseconds <= 0) {
    return 0;
  }

  return Math.floor(diffInMilliseconds / 60000);
}

export async function getMonthlyAttendanceReport(
  filters: MonthlyAttendanceReportFilters,
): Promise<MonthlyAttendanceReportItem[]> {
  const { start, end } = getMonthDateRange(filters.month, filters.year);

  const employeeWhere: Prisma.EmployeeWhereInput = {
    isActive: true,
    employmentStatus: EmploymentStatus.ACTIVE,
    ...(filters.departmentId
      ? {
          departmentId: filters.departmentId,
        }
      : {}),
  };

  const employees = await prisma.employee.findMany({
    where: employeeWhere,
    orderBy: {
      fullName: "asc",
    },
    select: {
      id: true,
      fullName: true,
      department: {
        select: {
          name: true,
        },
      },
      employeeAttendanceGroups: {
        ...(filters.attendanceGroupId
          ? {
              where: {
                attendanceGroupId: filters.attendanceGroupId,
              },
            }
          : {}),
        select: {
          attendanceGroupId: true,
          attendanceGroup: {
            select: {
              id: true,
              name: true,
              activeDays: true,
            },
          },
        },
      },
    },
  });

  const employeeGroupSessions = employees.flatMap((employee) =>
    employee.employeeAttendanceGroups.map((employeeAttendanceGroup) => ({
      employeeId: employee.id,
      employeeName: employee.fullName,
      departmentName: employee.department.name,
      attendanceGroupId: employeeAttendanceGroup.attendanceGroup.id,
      attendanceGroupName: employeeAttendanceGroup.attendanceGroup.name,
      activeDays: employeeAttendanceGroup.attendanceGroup.activeDays,
    })),
  );

  if (employeeGroupSessions.length === 0) {
    return [];
  }

  const employeeIds = [...new Set(employeeGroupSessions.map((item) => item.employeeId))];
  const attendanceGroupIds = [...new Set(employeeGroupSessions.map((item) => item.attendanceGroupId))];

  const [attendances, leaveRecords] = await Promise.all([
    prisma.attendance.findMany({
      where: {
        employeeId: {
          in: employeeIds,
        },
        attendanceGroupId: {
          in: attendanceGroupIds,
        },
        attendanceDate: {
          gte: start,
          lte: end,
        },
      },
      select: {
        employeeId: true,
        attendanceGroupId: true,
        attendanceDate: true,
        checkInAt: true,
        status: true,
        attendanceGroup: {
          select: {
            checkInTime: true,
          },
        },
      },
    }),
    prisma.leaveRecord.findMany({
      where: {
        employeeId: {
          in: employeeIds,
        },
        date: {
          gte: start,
          lte: end,
        },
      },
      select: {
        employeeId: true,
        date: true,
        leaveType: true,
      },
    }),
  ]);

  const attendanceByEmployeeGroup = new Map<string, typeof attendances>();
  const attendanceDateKeyByEmployeeGroup = new Map<string, Set<string>>();

  for (const attendance of attendances) {
    const attendanceKey = `${attendance.employeeId}:${attendance.attendanceGroupId}`;
    const employeeAttendances = attendanceByEmployeeGroup.get(attendanceKey) ?? [];
    employeeAttendances.push(attendance);
    attendanceByEmployeeGroup.set(attendanceKey, employeeAttendances);

    const employeeAttendanceDates = attendanceDateKeyByEmployeeGroup.get(attendanceKey) ?? new Set<string>();
    employeeAttendanceDates.add(formatDateKey(attendance.attendanceDate));
    attendanceDateKeyByEmployeeGroup.set(attendanceKey, employeeAttendanceDates);
  }

  const leaveByEmployee = new Map<string, typeof leaveRecords>();
  const leaveDateKeyByEmployee = new Map<string, Set<string>>();

  for (const leaveRecord of leaveRecords) {
    const employeeLeaves = leaveByEmployee.get(leaveRecord.employeeId) ?? [];
    employeeLeaves.push(leaveRecord);
    leaveByEmployee.set(leaveRecord.employeeId, employeeLeaves);

    const employeeLeaveDates = leaveDateKeyByEmployee.get(leaveRecord.employeeId) ?? new Set<string>();
    employeeLeaveDates.add(formatDateKey(leaveRecord.date));
    leaveDateKeyByEmployee.set(leaveRecord.employeeId, employeeLeaveDates);
  }

  return employeeGroupSessions.map((session) => {
    const sessionKey = `${session.employeeId}:${session.attendanceGroupId}`;
    const employeeAttendances = attendanceByEmployeeGroup.get(sessionKey) ?? [];
    const employeeLeaves = leaveByEmployee.get(session.employeeId) ?? [];

    const present = employeeAttendances.filter((attendance) => attendance.status === AttendanceStatus.PRESENT).length;
    const lateAttendances = employeeAttendances.filter((attendance) => attendance.status === AttendanceStatus.LATE);
    const late = lateAttendances.length;
    const totalLateMinutes = lateAttendances.reduce((sum, attendance) => {
      return sum + calculateLateMinutes(attendance.attendanceDate, attendance.checkInAt, attendance.attendanceGroup.checkInTime);
    }, 0);

    const izin = employeeLeaves.filter((leaveRecord) => leaveRecord.leaveType === LeaveType.IZIN).length;
    const sakit = employeeLeaves.filter((leaveRecord) => leaveRecord.leaveType === LeaveType.SAKIT).length;
    const cuti = employeeLeaves.filter((leaveRecord) => leaveRecord.leaveType === LeaveType.CUTI).length;

    const attendanceDateKeys = attendanceDateKeyByEmployeeGroup.get(sessionKey) ?? new Set<string>();
    const leaveDateKeys = leaveDateKeyByEmployee.get(session.employeeId) ?? new Set<string>();

    let alfa = 0;
    let totalRequiredSessions = 0;
    const currentDate = new Date(start);

    while (currentDate <= end) {
      const dateKey = formatDateKey(currentDate);
      const isActiveDay = session.activeDays.includes(currentDate.getDay());
      const hasAttendance = attendanceDateKeys.has(dateKey);
      const hasLeave = leaveDateKeys.has(dateKey);

      if (isActiveDay) {
        totalRequiredSessions += 1;

        if (!hasAttendance && !hasLeave) {
          alfa += 1;
        }
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return {
      employeeId: session.employeeId,
      attendanceGroupId: session.attendanceGroupId,
      employeeName: session.employeeName,
      departmentName: session.departmentName,
      attendanceGroupName: session.attendanceGroupName,
      totalRequiredSessions,
      present,
      late,
      totalLateMinutes,
      izin,
      sakit,
      cuti,
      alfa,
    };
  });
}
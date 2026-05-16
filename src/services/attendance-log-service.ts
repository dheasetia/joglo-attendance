import { AttendanceLogResultType } from "@prisma/client";

import prisma from "@/lib/prisma";

export type AttendanceLogFilters = {
  date?: string;
  result?: AttendanceLogResultType;
  uid?: string;
  employeeId?: string;
};

export type AttendanceLogListItem = {
  id: string;
  scannedAt: Date;
  uid: string;
  employeeName: string | null;
  result: AttendanceLogResultType;
  message: string | null;
  kioskAdminName: string | null;
};

export type AttendanceLogEmployeeOption = {
  id: string;
  name: string;
};

function parseDateStart(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

function parseDateEnd(value: string): Date {
  return new Date(`${value}T23:59:59.999`);
}

export async function getAttendanceLogs(filters: AttendanceLogFilters): Promise<AttendanceLogListItem[]> {
  const logs = await prisma.attendanceLog.findMany({
    where: {
      ...(filters.date
        ? {
            scannedAt: {
              gte: parseDateStart(filters.date),
              lte: parseDateEnd(filters.date),
            },
          }
        : {}),
      ...(filters.result
        ? {
            resultType: filters.result,
          }
        : {}),
      ...(filters.uid
        ? {
            uidInput: {
              contains: filters.uid,
              mode: "insensitive",
            },
          }
        : {}),
      ...(filters.employeeId
        ? {
            employeeId: filters.employeeId,
          }
        : {}),
    },
    orderBy: {
      scannedAt: "desc",
    },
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
      kioskAdmin: {
        select: {
          name: true,
        },
      },
    },
  });

  return logs.map((log) => ({
    id: log.id,
    scannedAt: log.scannedAt,
    uid: log.uidInput,
    employeeName: log.employee?.fullName ?? null,
    result: log.resultType,
    message: log.message,
    kioskAdminName: log.kioskAdmin?.name ?? null,
  }));
}

export async function getAttendanceLogFilterOptions(): Promise<{ employees: AttendanceLogEmployeeOption[] }> {
  const employees = await prisma.employee.findMany({
    orderBy: {
      fullName: "asc",
    },
    select: {
      id: true,
      fullName: true,
    },
  });

  return {
    employees: employees.map((employee) => ({
      id: employee.id,
      name: employee.fullName,
    })),
  };
}

import {
  AttendanceLogResultType,
  AttendanceStatus,
  EmploymentStatus,
  LeaveType,
  Prisma,
  RfidCardStatus,
} from "@prisma/client";

import prisma from "@/lib/prisma";

export type AttendanceListFilters = {
  date?: string;
  departmentId?: string;
  attendanceGroupId?: string;
  status?: AttendanceStatus;
};

export type AttendanceListItem = {
  id: string;
  date: Date;
  employeeName: string;
  departmentName: string;
  attendanceGroupName: string;
  scheduledCheckInTime: string;
  checkInAt: Date | null;
  scheduledCheckOutTime: string;
  checkOutAt: Date | null;
  status: AttendanceStatus;
  lateMinutes: number;
  source: "RFID" | "-";
};

export type AttendanceDailySummary = {
  totalActiveEmployees: number;
  present: number;
  late: number;
  izin: number;
  sakit: number;
  cuti: number;
  notCheckedIn: number;
};

export type AttendanceFilterOption = {
  id: string;
  name: string;
};

export type ProcessRfidScanResult = {
  success: boolean;
  result: string;
  message: string;
  employeeName?: string;
  employeePhotoUrl?: string;
  departmentName?: string;
  attendanceGroupName?: string;
  attendanceStatus?: string;
  checkType?: "check_in" | "check_out" | "none";
  lateMinutes?: number;
  scannedAt: string;
};

type ScanCheckType = "check_in" | "check_out" | "none";

type ScanContext = {
  checkType: ScanCheckType;
  attendanceDate: Date;
  matchedWindowStart: Date | null;
};

type ActiveAttendanceGroup = {
  id: string;
  name: string;
  checkInWindowStart: string;
  checkInWindowEnd: string;
  checkInTime: string;
  checkOutWindowStart: string;
  checkOutWindowEnd: string;
  lateToleranceMinutes: number;
  activeDays: number[];
  isOvernightShift: boolean;
};

type AttendanceLogWritePayload = {
  uidInput: string;
  scannedAt: Date;
  kioskAdminId?: string;
  employeeId?: string;
  attendanceId?: string;
  resultType: AttendanceLogResultType;
  message: string;
};

function parseDateStart(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

function parseDateEnd(value: string): Date {
  return new Date(`${value}T23:59:59.999`);
}

function parseHourMinute(timeValue: string): { hour: number; minute: number } {
  const [hourString, minuteString] = timeValue.split(":");

  return {
    hour: Number(hourString),
    minute: Number(minuteString),
  };
}

function toDateOnly(value: Date): Date {
  const dateOnly = new Date(value);
  dateOnly.setHours(0, 0, 0, 0);

  return dateOnly;
}

function addDays(value: Date, days: number): Date {
  const copiedDate = new Date(value);
  copiedDate.setDate(copiedDate.getDate() + days);

  return copiedDate;
}

function setTimeOnDate(baseDate: Date, timeValue: string): Date {
  const { hour, minute } = parseHourMinute(timeValue);
  const withTime = new Date(baseDate);
  withTime.setHours(hour, minute, 0, 0);

  return withTime;
}

function isWithinWindow(scannedAt: Date, windowStart: Date, windowEnd: Date): boolean {
  return scannedAt.getTime() >= windowStart.getTime() && scannedAt.getTime() <= windowEnd.getTime();
}

function isEmployeeActive(employee: { isActive: boolean; employmentStatus: EmploymentStatus }): boolean {
  return employee.isActive && employee.employmentStatus === EmploymentStatus.ACTIVE;
}

function isAttendanceGroupActiveOnCurrentDay(attendanceGroup: { activeDays: number[] }, scannedAt: Date): boolean {
  return attendanceGroup.activeDays.includes(scannedAt.getDay());
}

function resolveScanContext(params: {
  scannedAt: Date;
  attendanceGroup: {
    checkInWindowStart: string;
    checkInWindowEnd: string;
    checkOutWindowStart: string;
    checkOutWindowEnd: string;
    isOvernightShift: boolean;
  };
}): ScanContext {
  const attendanceDateToday = toDateOnly(params.scannedAt);
  const candidateDates = params.attendanceGroup.isOvernightShift
    ? [attendanceDateToday, addDays(attendanceDateToday, -1)]
    : [attendanceDateToday];

  for (const candidateDate of candidateDates) {
    const checkInWindowStart = setTimeOnDate(candidateDate, params.attendanceGroup.checkInWindowStart);
    const checkInWindowEnd = setTimeOnDate(candidateDate, params.attendanceGroup.checkInWindowEnd);
    const checkOutWindowBaseDate = params.attendanceGroup.isOvernightShift ? addDays(candidateDate, 1) : candidateDate;
    const checkOutWindowStart = setTimeOnDate(checkOutWindowBaseDate, params.attendanceGroup.checkOutWindowStart);
    const checkOutWindowEnd = setTimeOnDate(checkOutWindowBaseDate, params.attendanceGroup.checkOutWindowEnd);

    if (isWithinWindow(params.scannedAt, checkInWindowStart, checkInWindowEnd)) {
      return {
        checkType: "check_in",
        attendanceDate: candidateDate,
        matchedWindowStart: checkInWindowStart,
      };
    }

    if (isWithinWindow(params.scannedAt, checkOutWindowStart, checkOutWindowEnd)) {
      return {
        checkType: "check_out",
        attendanceDate: candidateDate,
        matchedWindowStart: checkOutWindowStart,
      };
    }
  }

  return {
    checkType: "none",
    attendanceDate: attendanceDateToday,
    matchedWindowStart: null,
  };
}

function sortByWindowPriority(
  groupContexts: { attendanceGroup: ActiveAttendanceGroup; context: ScanContext }[],
  scannedAt: Date,
): { attendanceGroup: ActiveAttendanceGroup; context: ScanContext }[] {
  return [...groupContexts].sort((a, b) => {
    const aStartDiff =
      a.context.matchedWindowStart === null
        ? Number.MAX_SAFE_INTEGER
        : Math.abs(scannedAt.getTime() - a.context.matchedWindowStart.getTime());
    const bStartDiff =
      b.context.matchedWindowStart === null
        ? Number.MAX_SAFE_INTEGER
        : Math.abs(scannedAt.getTime() - b.context.matchedWindowStart.getTime());

    if (aStartDiff !== bStartDiff) {
      return aStartDiff - bStartDiff;
    }

    return a.attendanceGroup.name.localeCompare(b.attendanceGroup.name, "id");
  });
}

function calculateIsLate(params: {
  attendanceDate: Date;
  checkInAt: Date;
  startTime: string;
  lateToleranceMinutes: number;
}): boolean {
  const startDateTime = setTimeOnDate(params.attendanceDate, params.startTime);
  startDateTime.setMinutes(startDateTime.getMinutes() + params.lateToleranceMinutes);

  return params.checkInAt.getTime() > startDateTime.getTime();
}

async function createAttendanceLog(
  tx: Prisma.TransactionClient,
  payload: AttendanceLogWritePayload,
): Promise<void> {
  await tx.attendanceLog.create({
    data: {
      uidInput: payload.uidInput,
      scannedAt: payload.scannedAt,
      kioskAdminId: payload.kioskAdminId,
      employeeId: payload.employeeId,
      attendanceId: payload.attendanceId,
      resultType: payload.resultType,
      message: payload.message,
    },
  });
}

function createProcessResult(params: {
  success: boolean;
  result: string;
  message: string;
  scannedAt: Date;
  employeeName?: string;
  employeePhotoUrl?: string;
  departmentName?: string;
  attendanceGroupName?: string;
  attendanceStatus?: string;
  checkType?: "check_in" | "check_out" | "none";
  lateMinutes?: number;
}): ProcessRfidScanResult {
  return {
    success: params.success,
    result: params.result,
    message: params.message,
    employeeName: params.employeeName,
    employeePhotoUrl: params.employeePhotoUrl,
    departmentName: params.departmentName,
    attendanceGroupName: params.attendanceGroupName,
    attendanceStatus: params.attendanceStatus,
    checkType: params.checkType,
    lateMinutes: params.lateMinutes,
    scannedAt: params.scannedAt.toISOString(),
  };
}

export async function processRfidScan(uid: string, openedByUserId: string): Promise<ProcessRfidScanResult> {
  const scannedAt = new Date();

  try {
    return await prisma.$transaction(async (tx) => {
      const rfidCard = await tx.rfidCard.findUnique({
        where: {
          uid,
        },
        select: {
          id: true,
          status: true,
          employee: {
            select: {
              id: true,
              fullName: true,
              photoUrl: true,
              isActive: true,
              employmentStatus: true,
              department: {
                select: {
                  name: true,
                },
              },
              employeeAttendanceGroups: {
                where: {
                  attendanceGroup: {
                    isActive: true,
                  },
                },
                orderBy: {
                  createdAt: "asc",
                },
                select: {
                  attendanceGroup: {
                    select: {
                      id: true,
                      name: true,
                      checkInWindowStart: true,
                      checkInWindowEnd: true,
                      checkInTime: true,
                      checkOutWindowStart: true,
                      checkOutWindowEnd: true,
                      lateToleranceMinutes: true,
                      activeDays: true,
                      isOvernightShift: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!rfidCard) {
        await createAttendanceLog(tx, {
          uidInput: uid,
          scannedAt,
          kioskAdminId: openedByUserId,
          resultType: AttendanceLogResultType.UNKNOWN_CARD,
          message: "UID tidak terdaftar.",
        });

        return createProcessResult({
          success: false,
          result: AttendanceLogResultType.UNKNOWN_CARD,
          message: "Kartu RFID tidak dikenal.",
          checkType: "none",
          scannedAt,
        });
      }

      if (rfidCard.status !== RfidCardStatus.ACTIVE) {
        await createAttendanceLog(tx, {
          uidInput: uid,
          scannedAt,
          kioskAdminId: openedByUserId,
          employeeId: rfidCard.employee.id,
          resultType: AttendanceLogResultType.INACTIVE_CARD,
          message: "Kartu RFID nonaktif.",
        });

        return createProcessResult({
          success: false,
          result: AttendanceLogResultType.INACTIVE_CARD,
          message: "Kartu RFID nonaktif.",
          employeeName: rfidCard.employee.fullName,
          employeePhotoUrl: rfidCard.employee.photoUrl ?? undefined,
          departmentName: rfidCard.employee.department.name,
          checkType: "none",
          scannedAt,
        });
      }

      if (!isEmployeeActive(rfidCard.employee)) {
        await createAttendanceLog(tx, {
          uidInput: uid,
          scannedAt,
          kioskAdminId: openedByUserId,
          employeeId: rfidCard.employee.id,
          resultType: AttendanceLogResultType.INACTIVE_EMPLOYEE,
          message: "Pegawai nonaktif.",
        });

        return createProcessResult({
          success: false,
          result: AttendanceLogResultType.INACTIVE_EMPLOYEE,
          message: "Pegawai nonaktif, scan ditolak.",
          employeeName: rfidCard.employee.fullName,
          employeePhotoUrl: rfidCard.employee.photoUrl ?? undefined,
          departmentName: rfidCard.employee.department.name,
          checkType: "none",
          scannedAt,
        });
      }

      const activeAttendanceGroups: ActiveAttendanceGroup[] = rfidCard.employee.employeeAttendanceGroups.map(
        (employeeAttendanceGroup) => employeeAttendanceGroup.attendanceGroup,
      );

      if (activeAttendanceGroups.length === 0) {
        await createAttendanceLog(tx, {
          uidInput: uid,
          scannedAt,
          kioskAdminId: openedByUserId,
          employeeId: rfidCard.employee.id,
          resultType: AttendanceLogResultType.OUTSIDE_WINDOW,
          message: "Pegawai tidak memiliki grup absensi aktif.",
        });

        return createProcessResult({
          success: false,
          result: AttendanceLogResultType.OUTSIDE_WINDOW,
          message: "Pegawai tidak memiliki grup absensi aktif.",
          employeeName: rfidCard.employee.fullName,
          employeePhotoUrl: rfidCard.employee.photoUrl ?? undefined,
          departmentName: rfidCard.employee.department.name,
          checkType: "none",
          scannedAt,
        });
      }

      const groupContexts = activeAttendanceGroups
        .map((attendanceGroup) => ({
          attendanceGroup,
          context: resolveScanContext({
            scannedAt,
            attendanceGroup,
          }),
        }))
        .filter(
          (entry) =>
            entry.context.checkType !== "none" &&
            isAttendanceGroupActiveOnCurrentDay(entry.attendanceGroup, entry.context.attendanceDate),
        );

      if (groupContexts.length === 0) {
        await createAttendanceLog(tx, {
          uidInput: uid,
          scannedAt,
          kioskAdminId: openedByUserId,
          employeeId: rfidCard.employee.id,
          resultType: AttendanceLogResultType.OUTSIDE_WINDOW,
          message: "Scan di luar window check-in/check-out seluruh grup aktif.",
        });

        return createProcessResult({
          success: false,
          result: AttendanceLogResultType.OUTSIDE_WINDOW,
          message: "Scan di luar window check-in/check-out seluruh grup aktif.",
          employeeName: rfidCard.employee.fullName,
          employeePhotoUrl: rfidCard.employee.photoUrl ?? undefined,
          departmentName: rfidCard.employee.department.name,
          checkType: "none",
          scannedAt,
        });
      }

      let selectedGroupEntry:
        | {
            attendanceGroup: ActiveAttendanceGroup;
            context: ScanContext;
            existingAttendance: {
              id: string;
              checkInAt: Date | null;
              checkOutAt: Date | null;
              status: AttendanceStatus;
            } | null;
          }
        | undefined;

      const checkOutEntries = sortByWindowPriority(
        groupContexts.filter((entry) => entry.context.checkType === "check_out"),
        scannedAt,
      );

      for (const groupEntry of checkOutEntries) {
        const existingAttendance = await tx.attendance.findUnique({
          where: {
            employeeId_attendanceGroupId_attendanceDate: {
              employeeId: rfidCard.employee.id,
              attendanceGroupId: groupEntry.attendanceGroup.id,
              attendanceDate: toDateOnly(groupEntry.context.attendanceDate),
            },
          },
          select: {
            id: true,
            checkInAt: true,
            checkOutAt: true,
            status: true,
          },
        });

        if (existingAttendance?.checkInAt && !existingAttendance.checkOutAt) {
          selectedGroupEntry = {
            ...groupEntry,
            existingAttendance,
          };
          break;
        }
      }

      if (!selectedGroupEntry) {
        const firstCheckInEntry = sortByWindowPriority(
          groupContexts.filter((entry) => entry.context.checkType === "check_in"),
          scannedAt,
        )[0];

        if (firstCheckInEntry) {
          const existingAttendance = await tx.attendance.findUnique({
            where: {
              employeeId_attendanceGroupId_attendanceDate: {
                employeeId: rfidCard.employee.id,
                attendanceGroupId: firstCheckInEntry.attendanceGroup.id,
                attendanceDate: toDateOnly(firstCheckInEntry.context.attendanceDate),
              },
            },
            select: {
              id: true,
              checkInAt: true,
              checkOutAt: true,
              status: true,
            },
          });

          selectedGroupEntry = {
            ...firstCheckInEntry,
            existingAttendance,
          };
        }
      }

      if (!selectedGroupEntry) {
        await createAttendanceLog(tx, {
          uidInput: uid,
          scannedAt,
          kioskAdminId: openedByUserId,
          employeeId: rfidCard.employee.id,
          resultType: AttendanceLogResultType.OUTSIDE_WINDOW,
          message: "Tidak ada sesi absensi yang cocok dengan waktu scan.",
        });

        return createProcessResult({
          success: false,
          result: AttendanceLogResultType.OUTSIDE_WINDOW,
          message: "Tidak ada sesi absensi yang cocok dengan waktu scan.",
          employeeName: rfidCard.employee.fullName,
          employeePhotoUrl: rfidCard.employee.photoUrl ?? undefined,
          departmentName: rfidCard.employee.department.name,
          checkType: "none",
          scannedAt,
        });
      }

      const attendanceDate = toDateOnly(selectedGroupEntry.context.attendanceDate);
      const attendanceGroup = selectedGroupEntry.attendanceGroup;
      const existingAttendance = selectedGroupEntry.existingAttendance;

      if (selectedGroupEntry.context.checkType === "check_in") {
        if (existingAttendance?.checkInAt) {
          await createAttendanceLog(tx, {
            uidInput: uid,
            scannedAt,
            kioskAdminId: openedByUserId,
            employeeId: rfidCard.employee.id,
            attendanceId: existingAttendance.id,
            resultType: AttendanceLogResultType.DUPLICATE_SCAN,
            message: "Check-in sudah tercatat.",
          });

          return createProcessResult({
            success: false,
            result: AttendanceLogResultType.DUPLICATE_SCAN,
            message: "Check-in sudah tercatat sebelumnya.",
            employeeName: rfidCard.employee.fullName,
            employeePhotoUrl: rfidCard.employee.photoUrl ?? undefined,
            departmentName: rfidCard.employee.department.name,
            attendanceGroupName: attendanceGroup.name,
            attendanceStatus: existingAttendance.status,
            checkType: "check_in",
            lateMinutes: calculateLateMinutes(attendanceDate, existingAttendance.checkInAt, attendanceGroup.checkInTime),
            scannedAt,
          });
        }

        const isLate = calculateIsLate({
          attendanceDate,
          checkInAt: scannedAt,
          startTime: attendanceGroup.checkInTime,
          lateToleranceMinutes: attendanceGroup.lateToleranceMinutes,
        });
        const attendanceStatus = isLate ? AttendanceStatus.LATE : AttendanceStatus.PRESENT;

        const attendance = existingAttendance
          ? await tx.attendance.update({
              where: {
                id: existingAttendance.id,
              },
              data: {
                checkInAt: scannedAt,
                isLate,
                status: attendanceStatus,
              },
            })
          : await tx.attendance.create({
              data: {
                employeeId: rfidCard.employee.id,
                attendanceGroupId: attendanceGroup.id,
                attendanceDate,
                checkInAt: scannedAt,
                isLate,
                status: attendanceStatus,
              },
            });

        await createAttendanceLog(tx, {
          uidInput: uid,
          scannedAt,
          kioskAdminId: openedByUserId,
          employeeId: rfidCard.employee.id,
          attendanceId: attendance.id,
          resultType: AttendanceLogResultType.CHECKIN_ACCEPTED,
          message: isLate ? "Check-in berhasil, status terlambat." : "Check-in berhasil.",
        });

        return createProcessResult({
          success: true,
          result: AttendanceLogResultType.CHECKIN_ACCEPTED,
          message: isLate ? "Check-in berhasil (terlambat)." : "Check-in berhasil.",
          employeeName: rfidCard.employee.fullName,
          employeePhotoUrl: rfidCard.employee.photoUrl ?? undefined,
          departmentName: rfidCard.employee.department.name,
          attendanceGroupName: attendanceGroup.name,
          attendanceStatus,
          checkType: "check_in",
          lateMinutes: calculateLateMinutes(attendanceDate, scannedAt, attendanceGroup.checkInTime),
          scannedAt,
        });
      }

      if (existingAttendance?.checkOutAt) {
        await createAttendanceLog(tx, {
          uidInput: uid,
          scannedAt,
          kioskAdminId: openedByUserId,
          employeeId: rfidCard.employee.id,
          attendanceId: existingAttendance.id,
          resultType: AttendanceLogResultType.DUPLICATE_SCAN,
          message: "Check-out sudah tercatat.",
        });

        return createProcessResult({
          success: false,
          result: AttendanceLogResultType.DUPLICATE_SCAN,
          message: "Check-out sudah tercatat sebelumnya.",
          employeeName: rfidCard.employee.fullName,
          employeePhotoUrl: rfidCard.employee.photoUrl ?? undefined,
          departmentName: rfidCard.employee.department.name,
          attendanceGroupName: attendanceGroup.name,
          attendanceStatus: existingAttendance.status,
          checkType: "check_out",
          lateMinutes: calculateLateMinutes(attendanceDate, existingAttendance.checkInAt, attendanceGroup.checkInTime),
          scannedAt,
        });
      }

      if (!existingAttendance?.checkInAt) {
        await createAttendanceLog(tx, {
          uidInput: uid,
          scannedAt,
          kioskAdminId: openedByUserId,
          employeeId: rfidCard.employee.id,
          attendanceId: existingAttendance?.id,
          resultType: AttendanceLogResultType.ERROR,
          message: "Check-out ditolak karena check-in belum tercatat.",
        });

        return createProcessResult({
          success: false,
          result: AttendanceLogResultType.ERROR,
          message: "Check-out ditolak karena check-in belum tercatat.",
          employeeName: rfidCard.employee.fullName,
          employeePhotoUrl: rfidCard.employee.photoUrl ?? undefined,
          departmentName: rfidCard.employee.department.name,
          attendanceGroupName: attendanceGroup.name,
          checkType: "check_out",
          scannedAt,
        });
      }

      const attendance = await tx.attendance.update({
        where: {
          id: existingAttendance.id,
        },
        data: {
          checkOutAt: scannedAt,
        },
      });

      await createAttendanceLog(tx, {
        uidInput: uid,
        scannedAt,
        kioskAdminId: openedByUserId,
        employeeId: rfidCard.employee.id,
        attendanceId: attendance.id,
        resultType: AttendanceLogResultType.CHECKOUT_ACCEPTED,
        message: "Check-out berhasil.",
      });

      return createProcessResult({
        success: true,
        result: AttendanceLogResultType.CHECKOUT_ACCEPTED,
        message: "Check-out berhasil.",
        employeeName: rfidCard.employee.fullName,
        employeePhotoUrl: rfidCard.employee.photoUrl ?? undefined,
        departmentName: rfidCard.employee.department.name,
        attendanceGroupName: attendanceGroup.name,
        attendanceStatus: attendance.status,
        checkType: "check_out",
        lateMinutes: calculateLateMinutes(attendanceDate, existingAttendance.checkInAt, attendanceGroup.checkInTime),
        scannedAt,
      });
    });
  } catch {
    const fallbackMessage = "Terjadi kesalahan saat memproses scan RFID.";

    try {
      await prisma.attendanceLog.create({
        data: {
          uidInput: uid,
          scannedAt,
          kioskAdminId: openedByUserId,
          resultType: AttendanceLogResultType.ERROR,
          message: fallbackMessage,
        },
      });
    } catch {
      // no-op: best effort logging
    }

    return createProcessResult({
      success: false,
      result: AttendanceLogResultType.ERROR,
      message: fallbackMessage,
      checkType: "none",
      scannedAt,
    });
  }
}

function calculateLateMinutes(attendanceDate: Date, checkInAt: Date | null, scheduledCheckIn: string): number {
  if (!checkInAt) {
    return 0;
  }

  const { hour, minute } = parseHourMinute(scheduledCheckIn);
  const scheduledCheckInAt = new Date(attendanceDate);
  scheduledCheckInAt.setHours(hour, minute, 0, 0);

  const diffMs = checkInAt.getTime() - scheduledCheckInAt.getTime();

  if (diffMs <= 0) {
    return 0;
  }

  return Math.floor(diffMs / 60000);
}

export async function getAttendanceList(filters: AttendanceListFilters): Promise<AttendanceListItem[]> {
  const selectedDate = filters.date ?? new Date().toISOString().slice(0, 10);

  const attendances = await prisma.attendance.findMany({
    where: {
      attendanceDate: {
        gte: parseDateStart(selectedDate),
        lte: parseDateEnd(selectedDate),
      },
      ...(filters.departmentId
        ? {
            employee: {
              departmentId: filters.departmentId,
            },
          }
        : {}),
      ...(filters.attendanceGroupId
        ? {
            attendanceGroupId: filters.attendanceGroupId,
          }
        : {}),
      ...(filters.status
        ? {
            status: filters.status,
          }
        : {}),
    },
    orderBy: [{ attendanceDate: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      attendanceDate: true,
      checkInAt: true,
      checkOutAt: true,
      status: true,
      employee: {
        select: {
          fullName: true,
          department: {
            select: {
              name: true,
            },
          },
        },
      },
      attendanceGroup: {
        select: {
          name: true,
          checkInTime: true,
          checkOutTime: true,
        },
      },
      attendanceLogs: {
        where: {
          resultType: {
            in: ["CHECKIN_ACCEPTED", "CHECKOUT_ACCEPTED"],
          },
        },
        select: {
          id: true,
        },
        take: 1,
      },
    },
  });

  return attendances.map((attendance) => ({
    id: attendance.id,
    date: attendance.attendanceDate,
    employeeName: attendance.employee.fullName,
    departmentName: attendance.employee.department.name,
    attendanceGroupName: attendance.attendanceGroup.name,
    scheduledCheckInTime: attendance.attendanceGroup.checkInTime,
    checkInAt: attendance.checkInAt,
    scheduledCheckOutTime: attendance.attendanceGroup.checkOutTime,
    checkOutAt: attendance.checkOutAt,
    status: attendance.status,
    lateMinutes: calculateLateMinutes(
      attendance.attendanceDate,
      attendance.checkInAt,
      attendance.attendanceGroup.checkInTime,
    ),
    source: attendance.attendanceLogs.length > 0 ? "RFID" : "-",
  }));
}

export async function getAttendanceDailySummary(filters: AttendanceListFilters): Promise<AttendanceDailySummary> {
  const selectedDate = filters.date ?? new Date().toISOString().slice(0, 10);
  const employeeFilter: Prisma.EmployeeWhereInput = {
    isActive: true,
    employmentStatus: EmploymentStatus.ACTIVE,
    ...(filters.departmentId
      ? {
          departmentId: filters.departmentId,
        }
      : {}),
  };

  const dateStart = parseDateStart(selectedDate);
  const dateEnd = parseDateEnd(selectedDate);

  const employees = await prisma.employee.findMany({
    where: employeeFilter,
    select: {
      id: true,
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
        },
      },
    },
  });

  const totalActiveEmployees = employees.length;
  const employeeGroupPairs = employees.flatMap((employee) =>
    employee.employeeAttendanceGroups.map((employeeAttendanceGroup) => ({
      employeeId: employee.id,
      attendanceGroupId: employeeAttendanceGroup.attendanceGroupId,
    })),
  );

  if (employeeGroupPairs.length === 0) {
    return {
      totalActiveEmployees,
      present: 0,
      late: 0,
      izin: 0,
      sakit: 0,
      cuti: 0,
      notCheckedIn: 0,
    };
  }

  const employeeIds = [...new Set(employeeGroupPairs.map((pair) => pair.employeeId))];
  const attendanceGroupIds = [...new Set(employeeGroupPairs.map((pair) => pair.attendanceGroupId))];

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
          gte: dateStart,
          lte: dateEnd,
        },
      },
      select: {
        employeeId: true,
        attendanceGroupId: true,
        status: true,
      },
    }),
    prisma.leaveRecord.findMany({
      where: {
        employeeId: {
          in: employeeIds,
        },
        date: {
          gte: dateStart,
          lte: dateEnd,
        },
      },
      select: {
        employeeId: true,
        leaveType: true,
      },
    }),
  ]);

  let present = 0;
  let late = 0;

  const attendancePairSet = new Set<string>();

  for (const attendance of attendances) {
    const pairKey = `${attendance.employeeId}:${attendance.attendanceGroupId}`;
    attendancePairSet.add(pairKey);

    if (attendance.status === AttendanceStatus.PRESENT) {
      present += 1;
      continue;
    }

    if (attendance.status === AttendanceStatus.LATE) {
      late += 1;
    }
  }

  let izin = 0;
  let sakit = 0;
  let cuti = 0;

  for (const leaveRecord of leaveRecords) {
    if (leaveRecord.leaveType === LeaveType.IZIN) {
      izin += 1;
      continue;
    }

    if (leaveRecord.leaveType === LeaveType.SAKIT) {
      sakit += 1;
      continue;
    }

    if (leaveRecord.leaveType === LeaveType.CUTI) {
      cuti += 1;
    }
  }

  const notCheckedInRaw = employeeGroupPairs.length - attendancePairSet.size - leaveRecords.length;

  return {
    totalActiveEmployees,
    present,
    late,
    izin,
    sakit,
    cuti,
    notCheckedIn: Math.max(notCheckedInRaw, 0),
  };
}

export async function getAttendanceFilterOptions(): Promise<{
  departments: AttendanceFilterOption[];
  attendanceGroups: AttendanceFilterOption[];
}> {
  const [departments, attendanceGroups] = await Promise.all([
    prisma.department.findMany({
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
      },
    }),
    prisma.attendanceGroup.findMany({
      orderBy: {
        name: "asc",
      },
      select: {
        id: true,
        name: true,
      },
    }),
  ]);

  return {
    departments,
    attendanceGroups,
  };
}
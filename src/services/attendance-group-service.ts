import prisma from "@/lib/prisma";

type AttendanceGroupPayload = {
  name: string;
  checkInStart: string;
  checkInEnd: string;
  startTime: string;
  lateToleranceMinutes: number;
  endTime: string;
  checkOutStart: string;
  checkOutEnd: string;
  activeDays: number[];
  isOvernightShift: boolean;
  isActive: boolean;
};

export type AttendanceGroupListItem = {
  id: string;
  name: string;
  checkInStart: string;
  checkInEnd: string;
  startTime: string;
  lateToleranceMinutes: number;
  endTime: string;
  checkOutStart: string;
  checkOutEnd: string;
  activeDays: number[];
  isOvernightShift: boolean;
  isActive: boolean;
  employeeCount: number;
};

export async function getAttendanceGroupList(): Promise<AttendanceGroupListItem[]> {
  const attendanceGroups = await prisma.attendanceGroup.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      checkInWindowStart: true,
      checkInWindowEnd: true,
      checkInTime: true,
      lateToleranceMinutes: true,
      checkOutTime: true,
      checkOutWindowStart: true,
      checkOutWindowEnd: true,
      activeDays: true,
      isOvernightShift: true,
      isActive: true,
      _count: {
        select: {
          employees: true,
        },
      },
    },
  });

  return attendanceGroups.map((attendanceGroup) => ({
    id: attendanceGroup.id,
    name: attendanceGroup.name,
    checkInStart: attendanceGroup.checkInWindowStart,
    checkInEnd: attendanceGroup.checkInWindowEnd,
    startTime: attendanceGroup.checkInTime,
    lateToleranceMinutes: attendanceGroup.lateToleranceMinutes,
    endTime: attendanceGroup.checkOutTime,
    checkOutStart: attendanceGroup.checkOutWindowStart,
    checkOutEnd: attendanceGroup.checkOutWindowEnd,
    activeDays: attendanceGroup.activeDays,
    isOvernightShift: attendanceGroup.isOvernightShift,
    isActive: attendanceGroup.isActive,
    employeeCount: attendanceGroup._count.employees,
  }));
}

export async function createAttendanceGroup(payload: AttendanceGroupPayload): Promise<void> {
  await prisma.attendanceGroup.create({
    data: {
      name: payload.name,
      checkInWindowStart: payload.checkInStart,
      checkInWindowEnd: payload.checkInEnd,
      checkInTime: payload.startTime,
      lateToleranceMinutes: payload.lateToleranceMinutes,
      checkOutTime: payload.endTime,
      checkOutWindowStart: payload.checkOutStart,
      checkOutWindowEnd: payload.checkOutEnd,
      activeDays: payload.activeDays,
      isOvernightShift: payload.isOvernightShift,
      isActive: payload.isActive,
    },
  });
}

export async function updateAttendanceGroup(
  attendanceGroupId: string,
  payload: AttendanceGroupPayload,
): Promise<void> {
  await prisma.attendanceGroup.update({
    where: {
      id: attendanceGroupId,
    },
    data: {
      name: payload.name,
      checkInWindowStart: payload.checkInStart,
      checkInWindowEnd: payload.checkInEnd,
      checkInTime: payload.startTime,
      lateToleranceMinutes: payload.lateToleranceMinutes,
      checkOutTime: payload.endTime,
      checkOutWindowStart: payload.checkOutStart,
      checkOutWindowEnd: payload.checkOutEnd,
      activeDays: payload.activeDays,
      isOvernightShift: payload.isOvernightShift,
      isActive: payload.isActive,
    },
  });
}

export async function deleteAttendanceGroup(
  attendanceGroupId: string,
): Promise<{ success: boolean; errorMessage?: string }> {
  const linkedEmployeeCount = await prisma.employee.count({
    where: {
      attendanceGroupId,
    },
  });

  if (linkedEmployeeCount > 0) {
    return {
      success: false,
      errorMessage: "Grup absensi tidak bisa dihapus karena sudah dipakai pegawai.",
    };
  }

  await prisma.attendanceGroup.delete({
    where: {
      id: attendanceGroupId,
    },
  });

  return { success: true };
}
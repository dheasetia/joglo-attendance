import { Prisma } from "@prisma/client";

import prisma from "@/lib/prisma";

const AUTO_EMPLOYEE_CODE_PREFIX = "AUTO-EMP-";

type EmployeePayload = {
  employeeNumber: string | null;
  name: string;
  departmentId: string;
  photoUrl: string | null;
  attendanceGroupIds: string[];
  isActive: boolean;
};

export type EmployeeListItem = {
  id: string;
  employeeNumber: string | null;
  name: string;
  departmentId: string;
  departmentName: string;
  photoUrl: string | null;
  activeAttendanceGroups: Array<{
    id: string;
    name: string;
  }>;
  position: string | null;
  employeeType: string | null;
  phone: string | null;
  isActive: boolean;
  notes: string | null;
};

export type EmployeeFormOption = {
  id: string;
  name: string;
};

function parseEmployeeNumberFromCode(employeeCode: string): string | null {
  if (employeeCode.startsWith(AUTO_EMPLOYEE_CODE_PREFIX)) {
    return null;
  }

  return employeeCode;
}

function buildAutoEmployeeCode(): string {
  return `${AUTO_EMPLOYEE_CODE_PREFIX}${Date.now().toString(36).toUpperCase()}`;
}

async function createUniqueAutoEmployeeCode(): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const candidate = buildAutoEmployeeCode();
    const existing = await prisma.employee.findUnique({
      where: {
        employeeCode: candidate,
      },
      select: {
        id: true,
      },
    });

    if (!existing) {
      return candidate;
    }
  }

  throw new Error("Gagal membuat nomor pegawai otomatis yang unik. Silakan coba lagi.");
}

function isEmployeeCodeUniqueError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    Array.isArray(error.meta?.target) &&
    error.meta.target.includes("employeeCode")
  );
}

export async function getEmployeeList(): Promise<EmployeeListItem[]> {
  const employees = await prisma.employee.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      employeeCode: true,
      fullName: true,
      departmentId: true,
      photoUrl: true,
      isActive: true,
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
          attendanceGroup: {
            name: "asc",
          },
        },
        select: {
          attendanceGroup: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  return employees.map((employee) => ({
    id: employee.id,
    employeeNumber: parseEmployeeNumberFromCode(employee.employeeCode),
    name: employee.fullName,
    departmentId: employee.departmentId,
    departmentName: employee.department.name,
    photoUrl: employee.photoUrl,
    activeAttendanceGroups: employee.employeeAttendanceGroups.map((employeeAttendanceGroup) => ({
      id: employeeAttendanceGroup.attendanceGroup.id,
      name: employeeAttendanceGroup.attendanceGroup.name,
    })),
    position: null,
    employeeType: null,
    phone: null,
    isActive: employee.isActive,
    notes: null,
  }));
}

export async function getActiveDepartmentOptions(): Promise<EmployeeFormOption[]> {
  return prisma.department.findMany({
    where: {
      isActive: true,
    },
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
    },
  });

}

export async function getActiveAttendanceGroupOptions(): Promise<EmployeeFormOption[]> {
  return prisma.attendanceGroup.findMany({
    where: {
      isActive: true,
    },
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
    },
  });

}

export async function createEmployee(payload: EmployeePayload): Promise<{ success: boolean; errorMessage?: string }> {
  const primaryAttendanceGroupId = payload.attendanceGroupIds[0];

  if (!primaryAttendanceGroupId) {
    return {
      success: false,
      errorMessage: "Minimal satu grup absensi wajib dipilih.",
    };
  }

  try {
    await prisma.employee.create({
      data: {
        employeeCode: payload.employeeNumber ?? (await createUniqueAutoEmployeeCode()),
        fullName: payload.name,
        departmentId: payload.departmentId,
        photoUrl: payload.photoUrl,
        attendanceGroupId: primaryAttendanceGroupId,
        isActive: payload.isActive,
        employeeAttendanceGroups: {
          create: payload.attendanceGroupIds.map((attendanceGroupId) => ({
            attendanceGroupId,
          })),
        },
      },
    });

    return { success: true };
  } catch (error) {
    if (isEmployeeCodeUniqueError(error)) {
      return {
        success: false,
        errorMessage: "Nomor pegawai sudah digunakan.",
      };
    }

    throw error;
  }
}

export async function updateEmployee(
  employeeId: string,
  payload: EmployeePayload,
): Promise<{ success: boolean; errorMessage?: string }> {
  const primaryAttendanceGroupId = payload.attendanceGroupIds[0];

  if (!primaryAttendanceGroupId) {
    return {
      success: false,
      errorMessage: "Minimal satu grup absensi wajib dipilih.",
    };
  }

  const existingEmployee = await prisma.employee.findUnique({
    where: {
      id: employeeId,
    },
    select: {
      employeeCode: true,
    },
  });

  if (!existingEmployee) {
    return {
      success: false,
      errorMessage: "Data pegawai tidak ditemukan.",
    };
  }

  const employeeCode = payload.employeeNumber
    ? payload.employeeNumber
    : parseEmployeeNumberFromCode(existingEmployee.employeeCode)
      ? await createUniqueAutoEmployeeCode()
      : existingEmployee.employeeCode;

  try {
    await prisma.employee.update({
      where: {
        id: employeeId,
      },
      data: {
        employeeCode,
        fullName: payload.name,
        departmentId: payload.departmentId,
        photoUrl: payload.photoUrl,
        attendanceGroupId: primaryAttendanceGroupId,
        isActive: payload.isActive,
        employeeAttendanceGroups: {
          deleteMany: {},
          create: payload.attendanceGroupIds.map((attendanceGroupId) => ({
            attendanceGroupId,
          })),
        },
      },
    });

    return { success: true };
  } catch (error) {
    if (isEmployeeCodeUniqueError(error)) {
      return {
        success: false,
        errorMessage: "Nomor pegawai sudah digunakan.",
      };
    }

    throw error;
  }
}

export async function deleteEmployee(employeeId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    // 1. Hapus relasi ke grup absensi
    await tx.employeeAttendanceGroup.deleteMany({
      where: { employeeId },
    });

    // 2. Hapus kartu RFID yang terkait
    await tx.rfidCard.deleteMany({
      where: { employeeId },
    });

    // 3. Update log absensi agar employeeId menjadi null (set null)
    // agar data log tetap ada untuk audit tapi tidak menghalangi penghapusan pegawai
    await tx.attendanceLog.updateMany({
      where: { employeeId },
      data: { employeeId: null },
    });

    // 4. Hapus data absensi harian
    await tx.attendance.deleteMany({
      where: { employeeId },
    });

    // 5. Hapus data izin/sakit/cuti
    await tx.leaveRecord.deleteMany({
      where: { employeeId },
    });

    // 6. Akhirnya hapus data pegawai
    await tx.employee.delete({
      where: { id: employeeId },
    });
  });
}
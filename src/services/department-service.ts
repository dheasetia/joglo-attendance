import { Prisma } from "@prisma/client";

import prisma from "@/lib/prisma";

type DepartmentPayload = {
  name: string;
  description: string | null;
  isActive: boolean;
};

export type DepartmentListItem = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  employeeCount: number;
};

export async function getDepartmentList(): Promise<DepartmentListItem[]> {
  const departments = await prisma.department.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      description: true,
      isActive: true,
      _count: {
        select: {
          employees: true,
        },
      },
    },
  });

  return departments.map((department) => ({
    id: department.id,
    name: department.name,
    description: department.description,
    isActive: department.isActive,
    employeeCount: department._count.employees,
  }));
}

function buildDepartmentCode(name: string): string {
  const normalizedName = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 16);

  const safePrefix = normalizedName.length > 0 ? normalizedName : "DEPARTMENT";

  return `${safePrefix}-${Date.now().toString(36).toUpperCase()}`;
}

export async function createDepartment(payload: DepartmentPayload): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await prisma.department.create({
        data: {
          code: buildDepartmentCode(payload.name),
          name: payload.name,
          description: payload.description,
          isActive: payload.isActive,
        },
      });

      return;
    } catch (error) {
      const isCodeConflict =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        Array.isArray(error.meta?.target) &&
        error.meta.target.includes("code");

      if (!isCodeConflict) {
        throw error;
      }
    }
  }

  throw new Error("Gagal membuat kode departemen unik. Silakan coba lagi.");
}

export async function updateDepartment(departmentId: string, payload: DepartmentPayload): Promise<void> {
  await prisma.department.update({
    where: {
      id: departmentId,
    },
    data: {
      name: payload.name,
      description: payload.description,
      isActive: payload.isActive,
    },
  });
}

export async function deleteDepartment(departmentId: string): Promise<{ success: boolean; errorMessage?: string }> {
  const linkedEmployeeCount = await prisma.employee.count({
    where: {
      departmentId,
    },
  });

  if (linkedEmployeeCount > 0) {
    return {
      success: false,
      errorMessage: "Departemen tidak bisa dihapus karena sudah dipakai pegawai.",
    };
  }

  await prisma.department.delete({
    where: {
      id: departmentId,
    },
  });

  return { success: true };
}
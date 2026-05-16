import { Prisma, RfidCardStatus } from "@prisma/client";

import prisma from "@/lib/prisma";

type RfidCardPayload = {
  uid: string;
  employeeId: string;
  isActive: boolean;
  issuedAt: Date;
  disabledAt: Date | null;
  notes: string | null;
};

export type RfidCardListItem = {
  id: string;
  uid: string;
  employeeId: string;
  employeeName: string;
  departmentName: string;
  isActive: boolean;
  issuedAt: Date;
  disabledAt: Date | null;
  notes: string | null;
};

export type RfidCardEmployeeOption = {
  id: string;
  name: string;
  departmentName: string;
};

type RfidCardMutationResult = {
  success: boolean;
  errorMessage?: string;
};

function isUidUniqueError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    Array.isArray(error.meta?.target) &&
    error.meta.target.includes("uid")
  );
}

function buildRfidCardData(payload: RfidCardPayload) {
  const revokedAt = payload.isActive ? null : (payload.disabledAt ?? new Date());

  return {
    uid: payload.uid,
    employeeId: payload.employeeId,
    status: payload.isActive ? RfidCardStatus.ACTIVE : RfidCardStatus.REVOKED,
    assignedAt: payload.issuedAt,
    revokedAt,
  };
}

export async function getRfidCardList(): Promise<RfidCardListItem[]> {
  const cards = await prisma.rfidCard.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      uid: true,
      employeeId: true,
      status: true,
      assignedAt: true,
      revokedAt: true,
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
    },
  });

  return cards.map((card) => ({
    id: card.id,
    uid: card.uid,
    employeeId: card.employeeId,
    employeeName: card.employee.fullName,
    departmentName: card.employee.department.name,
    isActive: card.status === RfidCardStatus.ACTIVE,
    issuedAt: card.assignedAt,
    disabledAt: card.revokedAt,
    notes: null,
  }));
}

export async function getActiveEmployeeOptions(): Promise<RfidCardEmployeeOption[]> {
  const employees = await prisma.employee.findMany({
    where: {
      isActive: true,
    },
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
    },
  });

  return employees.map((employee) => ({
    id: employee.id,
    name: employee.fullName,
    departmentName: employee.department.name,
  }));
}

export async function createRfidCard(payload: RfidCardPayload): Promise<RfidCardMutationResult> {
  try {
    await prisma.rfidCard.create({
      data: buildRfidCardData(payload),
    });

    return { success: true };
  } catch (error) {
    if (isUidUniqueError(error)) {
      return {
        success: false,
        errorMessage: "UID sudah digunakan oleh kartu lain.",
      };
    }

    throw error;
  }
}

export async function updateRfidCard(
  rfidCardId: string,
  payload: RfidCardPayload,
): Promise<RfidCardMutationResult> {
  try {
    await prisma.rfidCard.update({
      where: {
        id: rfidCardId,
      },
      data: buildRfidCardData(payload),
    });

    return { success: true };
  } catch (error) {
    if (isUidUniqueError(error)) {
      return {
        success: false,
        errorMessage: "UID sudah digunakan oleh kartu lain.",
      };
    }

    throw error;
  }
}

export async function deleteRfidCard(rfidCardId: string): Promise<void> {
  await prisma.rfidCard.delete({
    where: {
      id: rfidCardId,
    },
  });
}
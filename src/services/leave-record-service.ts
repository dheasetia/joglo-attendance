import { LeaveType } from "@prisma/client";

import prisma from "@/lib/prisma";

type LeaveRecordPayload = {
  employeeId: string;
  startDate: Date;
  endDate: Date;
  type: LeaveType;
  reason: string | null;
  status: "APPROVED";
  approvedByUserId: string;
  notes: string | null;
};

export type LeaveRecordListItem = {
  id: string;
  employeeId: string;
  employeeName: string;
  departmentName: string;
  startDate: Date;
  endDate: Date;
  type: LeaveType;
  reason: string | null;
  status: "APPROVED";
  approvedByUserId: string;
  notes: string | null;
};

export type LeaveRecordEmployeeOption = {
  id: string;
  name: string;
  departmentName: string;
};

export async function getLeaveRecordList(): Promise<LeaveRecordListItem[]> {
  const records = await prisma.leaveRecord.findMany({
    orderBy: {
      date: "desc",
    },
    select: {
      id: true,
      employeeId: true,
      date: true,
      leaveType: true,
      reason: true,
      createdById: true,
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

  return records.map((record) => ({
    id: record.id,
    employeeId: record.employeeId,
    employeeName: record.employee.fullName,
    departmentName: record.employee.department.name,
    startDate: record.date,
    endDate: record.date,
    type: record.leaveType,
    reason: record.reason,
    status: "APPROVED",
    approvedByUserId: record.createdById,
    notes: null,
  }));
}

export async function getActiveEmployeeOptionsForLeaveRecord(): Promise<LeaveRecordEmployeeOption[]> {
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

function mapPayloadToDbData(payload: LeaveRecordPayload) {
  return {
    employeeId: payload.employeeId,
    date: payload.startDate,
    leaveType: payload.type,
    reason: payload.reason,
    createdById: payload.approvedByUserId,
  };
}

export async function createLeaveRecord(payload: LeaveRecordPayload): Promise<void> {
  await prisma.leaveRecord.create({
    data: mapPayloadToDbData(payload),
  });
}

export async function updateLeaveRecord(leaveRecordId: string, payload: LeaveRecordPayload): Promise<void> {
  await prisma.leaveRecord.update({
    where: {
      id: leaveRecordId,
    },
    data: mapPayloadToDbData(payload),
  });
}

export async function deleteLeaveRecord(leaveRecordId: string): Promise<void> {
  await prisma.leaveRecord.delete({
    where: {
      id: leaveRecordId,
    },
  });
}

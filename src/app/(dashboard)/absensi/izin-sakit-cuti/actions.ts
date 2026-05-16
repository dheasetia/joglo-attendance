"use server";

import { LeaveType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getAdminSession } from "@/lib/auth-session";
import { createLeaveRecord, deleteLeaveRecord, updateLeaveRecord } from "@/services/leave-record-service";

const leaveTypeValues = [LeaveType.IZIN, LeaveType.SAKIT, LeaveType.CUTI] as const;

const leaveRecordFormSchema = z
  .object({
    employeeId: z.string().trim().min(1, "Pegawai wajib dipilih."),
    startDate: z.string().trim().min(1, "Tanggal mulai wajib diisi."),
    endDate: z.string().trim().min(1, "Tanggal selesai wajib diisi."),
    type: z.enum(leaveTypeValues, {
      error: "Jenis wajib dipilih.",
    }),
    reason: z
      .string()
      .trim()
      .max(500, "Alasan maksimal 500 karakter.")
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null)),
    notes: z
      .string()
      .trim()
      .max(500, "Catatan maksimal 500 karakter.")
      .optional()
      .transform((value) => (value && value.length > 0 ? value : null)),
  })
  .superRefine((payload, ctx) => {
    const startDate = new Date(`${payload.startDate}T00:00:00`);
    const endDate = new Date(`${payload.endDate}T00:00:00`);

    if (Number.isNaN(startDate.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["startDate"],
        message: "Format tanggal mulai tidak valid.",
      });
    }

    if (Number.isNaN(endDate.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "Format tanggal selesai tidak valid.",
      });
    }

    if (!Number.isNaN(startDate.getTime()) && !Number.isNaN(endDate.getTime()) && endDate < startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
      });
    }
  });

const leaveRecordIdSchema = z.string().trim().min(1);

export type LeaveRecordFormValues = {
  employeeId: string;
  startDate: string;
  endDate: string;
  type: "IZIN" | "SAKIT" | "CUTI";
  reason: string;
  notes: string;
};

export type LeaveRecordActionState = {
  success: boolean;
  errorMessage?: string;
  formValues?: LeaveRecordFormValues;
};

function parseLeaveRecordPayload(formData: FormData) {
  return leaveRecordFormSchema.safeParse({
    employeeId: formData.get("employeeId"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate"),
    type: formData.get("type"),
    reason: formData.get("reason"),
    notes: formData.get("notes"),
  });
}

function extractLeaveRecordFormValues(formData: FormData): LeaveRecordFormValues {
  const rawType = String(formData.get("type") ?? "IZIN");

  return {
    employeeId: String(formData.get("employeeId") ?? ""),
    startDate: String(formData.get("startDate") ?? ""),
    endDate: String(formData.get("endDate") ?? ""),
    type: rawType === "SAKIT" || rawType === "CUTI" ? rawType : "IZIN",
    reason: String(formData.get("reason") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  };
}

function parseDateInput(value: string): Date {
  return new Date(`${value}T00:00:00`);
}

export async function createLeaveRecordAction(
  _previousState: LeaveRecordActionState,
  formData: FormData,
): Promise<LeaveRecordActionState> {
  const parsedPayload = parseLeaveRecordPayload(formData);
  const formValues = extractLeaveRecordFormValues(formData);

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data izin/sakit/cuti tidak valid.",
      formValues,
    };
  }

  const adminSession = await getAdminSession();

  if (!adminSession) {
    return {
      success: false,
      errorMessage: "Sesi admin tidak ditemukan. Silakan login ulang.",
      formValues,
    };
  }

  try {
    await createLeaveRecord({
      employeeId: parsedPayload.data.employeeId,
      startDate: parseDateInput(parsedPayload.data.startDate),
      endDate: parseDateInput(parsedPayload.data.endDate),
      type: parsedPayload.data.type,
      reason: parsedPayload.data.reason,
      status: "APPROVED",
      approvedByUserId: adminSession.userId,
      notes: parsedPayload.data.notes,
    });

    revalidatePath("/absensi/izin-sakit-cuti");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal menambah data izin/sakit/cuti. Silakan coba lagi.",
      formValues,
    };
  }
}

export async function updateLeaveRecordAction(formData: FormData): Promise<LeaveRecordActionState> {
  const parsedId = leaveRecordIdSchema.safeParse(formData.get("leaveRecordId"));

  if (!parsedId.success) {
    return {
      success: false,
      errorMessage: "Data izin/sakit/cuti tidak valid.",
    };
  }

  const parsedPayload = parseLeaveRecordPayload(formData);

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data izin/sakit/cuti tidak valid.",
    };
  }

  const adminSession = await getAdminSession();

  if (!adminSession) {
    return {
      success: false,
      errorMessage: "Sesi admin tidak ditemukan. Silakan login ulang.",
    };
  }

  try {
    await updateLeaveRecord(parsedId.data, {
      employeeId: parsedPayload.data.employeeId,
      startDate: parseDateInput(parsedPayload.data.startDate),
      endDate: parseDateInput(parsedPayload.data.endDate),
      type: parsedPayload.data.type,
      reason: parsedPayload.data.reason,
      status: "APPROVED",
      approvedByUserId: adminSession.userId,
      notes: parsedPayload.data.notes,
    });

    revalidatePath("/absensi/izin-sakit-cuti");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal memperbarui data izin/sakit/cuti. Silakan coba lagi.",
    };
  }
}

export async function deleteLeaveRecordAction(formData: FormData): Promise<LeaveRecordActionState> {
  const parsedId = leaveRecordIdSchema.safeParse(formData.get("leaveRecordId"));

  if (!parsedId.success) {
    return {
      success: false,
      errorMessage: "Data izin/sakit/cuti tidak valid.",
    };
  }

  try {
    await deleteLeaveRecord(parsedId.data);
    revalidatePath("/absensi/izin-sakit-cuti");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal menghapus data izin/sakit/cuti. Silakan coba lagi.",
    };
  }
}

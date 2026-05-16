"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  createAttendanceGroup,
  deleteAttendanceGroup,
  updateAttendanceGroup,
} from "@/services/attendance-group-service";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

function timeToMinutes(value: string): number {
  const [hour, minute] = value.split(":").map(Number);

  return hour * 60 + minute;
}

const attendanceGroupFormSchema = z
  .object({
    name: z.string({ message: "Nama wajib diisi." }).trim().min(1, "Nama wajib diisi."),
    checkInStart: z
      .string({ message: "Jam mulai check-in wajib diisi." })
      .regex(timeRegex, "Format jam mulai check-in tidak valid."),
    checkInEnd: z
      .string({ message: "Jam akhir check-in wajib diisi." })
      .regex(timeRegex, "Format jam akhir check-in tidak valid."),
    startTime: z
      .string({ message: "Jam masuk wajib diisi." })
      .regex(timeRegex, "Format jam masuk tidak valid."),
    lateToleranceMinutes: z.coerce
      .number({ message: "Toleransi keterlambatan wajib diisi." })
      .int("Toleransi keterlambatan harus bilangan bulat.")
      .min(0, "Toleransi keterlambatan minimal 0 menit."),
    endTime: z
      .string({ message: "Jam pulang wajib diisi." })
      .regex(timeRegex, "Format jam pulang tidak valid."),
    checkOutStart: z
      .string({ message: "Jam mulai check-out wajib diisi." })
      .regex(timeRegex, "Format jam mulai check-out tidak valid."),
    checkOutEnd: z
      .string({ message: "Jam akhir check-out wajib diisi." })
      .regex(timeRegex, "Format jam akhir check-out tidak valid."),
    activeDays: z
      .array(z.coerce.number().int().min(0).max(6), { message: "Hari aktif wajib dipilih." })
      .min(1, "Pilih minimal 1 hari aktif."),
    isOvernightShift: z.boolean(),
    isActive: z.boolean(),
    notes: z.string().optional(),
  })
  .superRefine((value, context) => {
    if (timeToMinutes(value.checkInStart) >= timeToMinutes(value.checkInEnd)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Jam mulai check-in harus sebelum jam akhir check-in.",
        path: ["checkInStart"],
      });
    }

    if (!value.isOvernightShift && timeToMinutes(value.checkOutStart) >= timeToMinutes(value.checkOutEnd)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Jam mulai check-out harus sebelum jam akhir check-out untuk shift normal.",
        path: ["checkOutStart"],
      });
    }
  });

const attendanceGroupIdSchema = z.string().min(1);

export type AttendanceGroupActionState = {
  success: boolean;
  errorMessage?: string;
  formValues?: AttendanceGroupFormValues;
};

export type AttendanceGroupFormValues = {
  name: string;
  checkInStart: string;
  checkInEnd: string;
  startTime: string;
  lateToleranceMinutes: string;
  endTime: string;
  checkOutStart: string;
  checkOutEnd: string;
  activeDays: number[];
  isOvernightShift: boolean;
  isActive: boolean;
  notes: string;
};

function parseActiveDays(formData: FormData): number[] {
  return formData.getAll("activeDays").map((value) => Number(value));
}

function parseAttendanceGroupPayload(formData: FormData) {
  return attendanceGroupFormSchema.safeParse({
    name: formData.get("name"),
    checkInStart: formData.get("checkInStart"),
    checkInEnd: formData.get("checkInEnd"),
    startTime: formData.get("startTime"),
    lateToleranceMinutes: formData.get("lateToleranceMinutes"),
    endTime: formData.get("endTime"),
    checkOutStart: formData.get("checkOutStart"),
    checkOutEnd: formData.get("checkOutEnd"),
    activeDays: parseActiveDays(formData),
    isOvernightShift: formData.get("isOvernightShift") === "on",
    isActive: formData.get("isActive") === "on",
    notes: formData.get("notes"),
  });
}

function extractAttendanceGroupFormValues(formData: FormData): AttendanceGroupFormValues {
  return {
    name: String(formData.get("name") ?? ""),
    checkInStart: String(formData.get("checkInStart") ?? ""),
    checkInEnd: String(formData.get("checkInEnd") ?? ""),
    startTime: String(formData.get("startTime") ?? ""),
    lateToleranceMinutes: String(formData.get("lateToleranceMinutes") ?? ""),
    endTime: String(formData.get("endTime") ?? ""),
    checkOutStart: String(formData.get("checkOutStart") ?? ""),
    checkOutEnd: String(formData.get("checkOutEnd") ?? ""),
    activeDays: parseActiveDays(formData),
    isOvernightShift: formData.get("isOvernightShift") === "on",
    isActive: formData.get("isActive") === "on",
    notes: String(formData.get("notes") ?? ""),
  };
}

export async function createAttendanceGroupAction(
  _previousState: AttendanceGroupActionState,
  formData: FormData,
): Promise<AttendanceGroupActionState> {
  const formValues = extractAttendanceGroupFormValues(formData);
  const parsedPayload = parseAttendanceGroupPayload(formData);

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data grup absensi tidak valid.",
      formValues,
    };
  }

  try {
    await createAttendanceGroup(parsedPayload.data);
    revalidatePath("/master/grup-absensi");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal menambah grup absensi. Silakan coba lagi.",
      formValues,
    };
  }
}

export async function updateAttendanceGroupAction(
  _previousState: AttendanceGroupActionState,
  formData: FormData,
): Promise<AttendanceGroupActionState> {
  const parsedId = attendanceGroupIdSchema.safeParse(formData.get("attendanceGroupId"));

  if (!parsedId.success) {
    return {
      success: false,
      errorMessage: "Data grup absensi tidak valid.",
    };
  }

  const parsedPayload = parseAttendanceGroupPayload(formData);

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data grup absensi tidak valid.",
    };
  }

  try {
    await updateAttendanceGroup(parsedId.data, parsedPayload.data);
    revalidatePath("/master/grup-absensi");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal memperbarui grup absensi. Silakan coba lagi.",
    };
  }
}

export async function deleteAttendanceGroupAction(
  _previousState: AttendanceGroupActionState,
  formData: FormData,
): Promise<AttendanceGroupActionState> {
  const parsedId = attendanceGroupIdSchema.safeParse(formData.get("attendanceGroupId"));

  if (!parsedId.success) {
    return {
      success: false,
      errorMessage: "Data grup absensi tidak valid.",
    };
  }

  try {
    const deletionResult = await deleteAttendanceGroup(parsedId.data);

    if (!deletionResult.success) {
      return {
        success: false,
        errorMessage: deletionResult.errorMessage,
      };
    }

    revalidatePath("/master/grup-absensi");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal menghapus grup absensi. Silakan coba lagi.",
    };
  }
}
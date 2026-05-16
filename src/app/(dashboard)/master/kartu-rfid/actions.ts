"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createRfidCard, deleteRfidCard, updateRfidCard } from "@/services/rfid-card-service";

const dateTimeLocalRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const optionalDateTimeSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null))
  .refine((value) => value === null || dateTimeLocalRegex.test(value), {
    message: "Format tanggal dan waktu tidak valid.",
  });

const rfidCardFormSchema = z.object({
  uid: z
    .string({ message: "UID wajib diisi." })
    .trim()
    .min(1, "UID wajib diisi.")
    .max(100, "UID maksimal 100 karakter."),
  employeeId: z.string().trim().min(1, "Pegawai wajib dipilih."),
  isActive: z.boolean(),
  issuedAt: z
    .string({ message: "Tanggal terbit wajib diisi." })
    .trim()
    .regex(dateTimeLocalRegex, "Format tanggal terbit tidak valid."),
  disabledAt: optionalDateTimeSchema,
  notes: z
    .string()
    .trim()
    .max(500, "Catatan maksimal 500 karakter.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

const rfidCardIdSchema = z.string().trim().min(1);

export type RfidCardActionState = {
  success: boolean;
  errorMessage?: string;
  formValues?: RfidCardFormValues;
};

export type RfidCardFormValues = {
  uid: string;
  employeeId: string;
  isActive: boolean;
  issuedAt: string;
  disabledAt: string;
  notes: string;
};

function parseDateTimeLocal(value: string): Date {
  return new Date(`${value}:00`);
}

function parseRfidCardPayload(formData: FormData) {
  return rfidCardFormSchema.safeParse({
    uid: formData.get("uid"),
    employeeId: formData.get("employeeId"),
    isActive: formData.get("isActive") === "on",
    issuedAt: formData.get("issuedAt"),
    disabledAt: formData.get("disabledAt"),
    notes: formData.get("notes"),
  });
}

function extractRfidCardFormValues(formData: FormData): RfidCardFormValues {
  return {
    uid: String(formData.get("uid") ?? ""),
    employeeId: String(formData.get("employeeId") ?? ""),
    isActive: formData.get("isActive") === "on",
    issuedAt: String(formData.get("issuedAt") ?? ""),
    disabledAt: String(formData.get("disabledAt") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  };
}

function mapParsedPayloadToServiceInput(parsedPayload: z.infer<typeof rfidCardFormSchema>) {
  return {
    uid: parsedPayload.uid,
    employeeId: parsedPayload.employeeId,
    isActive: parsedPayload.isActive,
    issuedAt: parseDateTimeLocal(parsedPayload.issuedAt),
    disabledAt: parsedPayload.disabledAt ? parseDateTimeLocal(parsedPayload.disabledAt) : null,
    notes: parsedPayload.notes,
  };
}

export async function createRfidCardAction(
  _previousState: RfidCardActionState,
  formData: FormData,
): Promise<RfidCardActionState> {
  const parsedPayload = parseRfidCardPayload(formData);
  const formValues = extractRfidCardFormValues(formData);

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data kartu RFID tidak valid.",
      formValues,
    };
  }

  try {
    const createResult = await createRfidCard(mapParsedPayloadToServiceInput(parsedPayload.data));

    if (!createResult.success) {
      return {
        ...createResult,
        formValues,
      };
    }

    revalidatePath("/master/kartu-rfid");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal menambah kartu RFID. Silakan coba lagi.",
      formValues,
    };
  }
}

export async function updateRfidCardAction(formData: FormData): Promise<RfidCardActionState> {
  const parsedId = rfidCardIdSchema.safeParse(formData.get("rfidCardId"));

  if (!parsedId.success) {
    return {
      success: false,
      errorMessage: "Data kartu RFID tidak valid.",
    };
  }

  const parsedPayload = parseRfidCardPayload(formData);

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data kartu RFID tidak valid.",
    };
  }

  try {
    const updateResult = await updateRfidCard(parsedId.data, mapParsedPayloadToServiceInput(parsedPayload.data));

    if (!updateResult.success) {
      return updateResult;
    }

    revalidatePath("/master/kartu-rfid");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal memperbarui kartu RFID. Silakan coba lagi.",
    };
  }
}

export async function deleteRfidCardAction(formData: FormData): Promise<RfidCardActionState> {
  const parsedId = rfidCardIdSchema.safeParse(formData.get("rfidCardId"));

  if (!parsedId.success) {
    return {
      success: false,
      errorMessage: "Data kartu RFID tidak valid.",
    };
  }

  try {
    await deleteRfidCard(parsedId.data);
    revalidatePath("/master/kartu-rfid");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal menghapus kartu RFID. Silakan coba lagi.",
    };
  }
}
"use server";

import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createEmployee, deleteEmployee, updateEmployee } from "@/services/employee-service";

const optionalTextSchema = z
  .string()
  .trim()
  .max(100, "Maksimal 100 karakter.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

const employeeFormSchema = z.object({
  employeeNumber: z
    .string()
    .trim()
    .max(100, "Nomor pegawai maksimal 100 karakter.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  name: z
    .string({ message: "Nama wajib diisi." })
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(100, "Nama maksimal 100 karakter."),
  departmentId: z.string().trim().min(1, "Departemen wajib dipilih."),
  photoUrl: z.preprocess(
    (value) => (typeof value === "string" ? value : ""),
    z
      .string()
      .trim()
      .optional()
      .or(z.literal(""))
      .transform((value) => (value && value.length > 0 ? value : null)),
  ),
  attendanceGroupIds: z
    .array(z.string().trim().min(1))
    .min(1, "Minimal satu grup absensi wajib dipilih."),
  position: optionalTextSchema,
  employeeType: optionalTextSchema,
  phone: z
    .string()
    .trim()
    .max(50, "No. telepon maksimal 50 karakter.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  isActive: z.boolean(),
  notes: z
    .string()
    .trim()
    .max(500, "Catatan maksimal 500 karakter.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

const employeeIdSchema = z.string().min(1);
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024;
const uploadsDirectory = path.join(process.cwd(), "public", "uploads", "employees");

function getStringFieldValue(value: FormDataEntryValue | null): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function getFileExtension(file: File): string | null {
  const lowerCaseName = file.name.toLowerCase();

  if (lowerCaseName.endsWith(".jpg") || lowerCaseName.endsWith(".jpeg")) {
    return "jpg";
  }

  if (lowerCaseName.endsWith(".png")) {
    return "png";
  }

  if (lowerCaseName.endsWith(".webp")) {
    return "webp";
  }

  if (file.type === "image/jpeg") {
    return "jpg";
  }

  if (file.type === "image/png") {
    return "png";
  }

  if (file.type === "image/webp") {
    return "webp";
  }

  return null;
}

async function uploadEmployeePhoto(formData: FormData): Promise<{ photoUrl: string | null; errorMessage?: string }> {
  const photoFile = formData.get("photoFile");
  const existingPhotoUrlValue = formData.get("existingPhotoUrl");
  const existingPhotoUrl = typeof existingPhotoUrlValue === "string" && existingPhotoUrlValue.trim().length > 0
    ? existingPhotoUrlValue.trim()
    : null;

  if (!(photoFile instanceof File) || photoFile.size === 0) {
    return { photoUrl: existingPhotoUrl };
  }

  if (!ALLOWED_IMAGE_TYPES.includes(photoFile.type)) {
    return { photoUrl: existingPhotoUrl, errorMessage: "Format foto tidak didukung. Gunakan jpg, jpeg, png, atau webp." };
  }

  if (photoFile.size > MAX_PHOTO_SIZE_BYTES) {
    return { photoUrl: existingPhotoUrl, errorMessage: "Ukuran foto maksimal 2 MB." };
  }

  const extension = getFileExtension(photoFile);

  if (!extension) {
    return { photoUrl: existingPhotoUrl, errorMessage: "Format foto tidak didukung. Gunakan jpg, jpeg, png, atau webp." };
  }

  await mkdir(uploadsDirectory, { recursive: true });

  const fileName = `employee-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}.${extension}`;
  const filePath = path.join(uploadsDirectory, fileName);
  const bytes = await photoFile.arrayBuffer();
  await writeFile(filePath, Buffer.from(bytes));

  return {
    photoUrl: `/uploads/employees/${fileName}`,
  };
}

export type EmployeeActionState = {
  success: boolean;
  errorMessage?: string;
};

function parseEmployeePayload(formData: FormData) {
  const attendanceGroupIds = formData
    .getAll("attendanceGroupIds")
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter((value) => value.length > 0);

  return employeeFormSchema.safeParse({
    employeeNumber: getStringFieldValue(formData.get("employeeNumber")),
    name: getStringFieldValue(formData.get("name")),
    departmentId: getStringFieldValue(formData.get("departmentId")),
    photoUrl: getStringFieldValue(formData.get("photoUrl")),
    attendanceGroupIds,
    position: getStringFieldValue(formData.get("position")),
    employeeType: getStringFieldValue(formData.get("employeeType")),
    phone: getStringFieldValue(formData.get("phone")),
    isActive: formData.get("isActive") === "on",
    notes: getStringFieldValue(formData.get("notes")),
  });
}

export async function createEmployeeAction(
  _previousState: EmployeeActionState,
  formData: FormData,
): Promise<EmployeeActionState> {
  const uploadResult = await uploadEmployeePhoto(formData);

  if (uploadResult.errorMessage) {
    return {
      success: false,
      errorMessage: uploadResult.errorMessage,
    };
  }

  if (uploadResult.photoUrl) {
    formData.set("photoUrl", uploadResult.photoUrl);
  }

  const parsedPayload = parseEmployeePayload(formData);

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data pegawai tidak valid.",
    };
  }

  try {
    const createResult = await createEmployee(parsedPayload.data);

    if (!createResult.success) {
      return createResult;
    }

    revalidatePath("/master/pegawai");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal menambah pegawai. Silakan coba lagi.",
    };
  }
}

export async function updateEmployeeAction(formData: FormData): Promise<EmployeeActionState> {
  const parsedId = employeeIdSchema.safeParse(formData.get("employeeId"));

  if (!parsedId.success) {
    return {
      success: false,
      errorMessage: "Data pegawai tidak valid.",
    };
  }

  const uploadResult = await uploadEmployeePhoto(formData);

  if (uploadResult.errorMessage) {
    return {
      success: false,
      errorMessage: uploadResult.errorMessage,
    };
  }

  if (uploadResult.photoUrl) {
    formData.set("photoUrl", uploadResult.photoUrl);
  } else {
    formData.set("photoUrl", "");
  }

  const parsedPayload = parseEmployeePayload(formData);

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data pegawai tidak valid.",
    };
  }

  try {
    const updateResult = await updateEmployee(parsedId.data, parsedPayload.data);

    if (!updateResult.success) {
      return updateResult;
    }

    revalidatePath("/master/pegawai");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal memperbarui pegawai. Silakan coba lagi.",
    };
  }
}

export async function deleteEmployeeAction(formData: FormData): Promise<EmployeeActionState> {
  const parsedId = employeeIdSchema.safeParse(formData.get("employeeId"));

  if (!parsedId.success) {
    return {
      success: false,
      errorMessage: "Data pegawai tidak valid.",
    };
  }

  try {
    await deleteEmployee(parsedId.data);
    revalidatePath("/master/pegawai");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal menghapus pegawai. Silakan coba lagi.",
    };
  }
}
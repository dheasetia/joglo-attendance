"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createDepartment, deleteDepartment, updateDepartment } from "@/services/department-service";

const departmentFormSchema = z.object({
  name: z
    .string({ message: "Nama wajib diisi." })
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(100, "Nama maksimal 100 karakter."),
  description: z
    .string()
    .trim()
    .max(500, "Keterangan maksimal 500 karakter.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  isActive: z.boolean(),
});

const departmentIdSchema = z.string().min(1);

export type DepartmentActionState = {
  success: boolean;
  errorMessage?: string;
};

export async function createDepartmentAction(
  _previousState: DepartmentActionState,
  formData: FormData,
): Promise<DepartmentActionState> {
  const parsedPayload = departmentFormSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    isActive: formData.get("isActive") === "on",
  });

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data departemen tidak valid.",
    };
  }

  try {
    await createDepartment(parsedPayload.data);
    revalidatePath("/master/departemen");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal menambah departemen. Silakan coba lagi.",
    };
  }
}

export async function updateDepartmentAction(
  _previousState: DepartmentActionState,
  formData: FormData,
): Promise<DepartmentActionState> {
  const parsedId = departmentIdSchema.safeParse(formData.get("departmentId"));

  if (!parsedId.success) {
    return {
      success: false,
      errorMessage: "Data departemen tidak valid.",
    };
  }

  const parsedPayload = departmentFormSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description"),
    isActive: formData.get("isActive") === "on",
  });

  if (!parsedPayload.success) {
    return {
      success: false,
      errorMessage: parsedPayload.error.issues[0]?.message ?? "Data departemen tidak valid.",
    };
  }

  try {
    await updateDepartment(parsedId.data, parsedPayload.data);
    revalidatePath("/master/departemen");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal memperbarui departemen. Silakan coba lagi.",
    };
  }
}

export async function deleteDepartmentAction(
  _previousState: DepartmentActionState,
  formData: FormData,
): Promise<DepartmentActionState> {
  const parsedId = departmentIdSchema.safeParse(formData.get("departmentId"));

  if (!parsedId.success) {
    return {
      success: false,
      errorMessage: "Data departemen tidak valid.",
    };
  }

  try {
    const deletionResult = await deleteDepartment(parsedId.data);

    if (!deletionResult.success) {
      return {
        success: false,
        errorMessage: deletionResult.errorMessage,
      };
    }

    revalidatePath("/master/departemen");

    return { success: true };
  } catch {
    return {
      success: false,
      errorMessage: "Gagal menghapus departemen. Silakan coba lagi.",
    };
  }
}
"use server";

import { UserRole } from "@prisma/client";
import { createUser, deleteUser, getUsers, updateUser } from "@/services/user-service";
import { CreateUserFormValues, UpdateUserFormValues, createUserSchema, updateUserSchema } from "@/lib/validations/user";
import { revalidatePath } from "next/cache";

export type UserActionState = {
  success: boolean;
  error?: string;
  message?: string;
};

export async function getUsersAction() {
  return await getUsers();
}

export async function createUserAction(
  prevState: UserActionState,
  formData: FormData
): Promise<UserActionState> {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const role = formData.get("role") as UserRole;
  const photoUrl = formData.get("photoUrl") as string;
  const isActive = formData.get("isActive") === "on";

  const data: CreateUserFormValues = {
    name,
    email,
    password,
    role,
    photoUrl: photoUrl || undefined,
    isActive,
  };

  const validation = createUserSchema.safeParse(data);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0].message,
    };
  }

  try {
    await createUser(data);
    revalidatePath("/settings/users");
    return {
      success: true,
      message: "User berhasil dibuat",
    };
  } catch (error: any) {
    if (error.code === "P2002") {
      return { success: false, error: "Email sudah terdaftar" };
    }
    return {
      success: false,
      error: "Gagal membuat user",
    };
  }
}

export async function updateUserAction(
  id: string,
  prevState: UserActionState,
  formData: FormData
): Promise<UserActionState> {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const role = formData.get("role") as UserRole;
  const photoUrl = formData.get("photoUrl") as string;
  const isActive = formData.get("isActive") === "on";

  const data: UpdateUserFormValues = {
    name,
    email,
    password: password || undefined,
    role,
    photoUrl: photoUrl || undefined,
    isActive,
  };

  const validation = updateUserSchema.safeParse(data);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0].message,
    };
  }

  try {
    await updateUser(id, data);
    revalidatePath("/settings/users");
    return {
      success: true,
      message: "User berhasil diperbarui",
    };
  } catch (error: any) {
    if (error.code === "P2002") {
      return { success: false, error: "Email sudah terdaftar" };
    }
    return {
      success: false,
      error: "Gagal memperbarui user",
    };
  }
}

export async function deleteUserAction(
  id: string,
  prevState: UserActionState
): Promise<UserActionState> {
  try {
    await deleteUser(id);
    revalidatePath("/settings/users");
    return {
      success: true,
      message: "User berhasil dihapus",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Gagal menghapus user",
    };
  }
}

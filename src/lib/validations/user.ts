import { z } from "zod";
import { UserRole } from "@prisma/client";

export const userSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi"),
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter").optional().or(z.literal("")),
  role: z.nativeEnum(UserRole, {
    error: "Role tidak valid",
  }),
  photoUrl: z.string().optional().or(z.literal("")),
  isActive: z.boolean().default(true),
});

export type UserFormValues = z.infer<typeof userSchema>;

export const createUserSchema = userSchema.extend({
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export type CreateUserFormValues = z.infer<typeof createUserSchema>;

export const updateUserSchema = userSchema.extend({
  password: z.string().min(6, "Password minimal 6 karakter").optional().or(z.literal("")),
});

export type UpdateUserFormValues = z.infer<typeof updateUserSchema>;

import { scryptSync, randomBytes } from "node:crypto";
import { UserRole } from "@prisma/client";
import prisma from "@/lib/prisma";
import { CreateUserFormValues, UpdateUserFormValues } from "@/lib/validations/user";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export async function getUsers() {
  return prisma.user.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      photoUrl: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      photoUrl: true,
      isActive: true,
    },
  });
}

export async function createUser(data: CreateUserFormValues) {
  const passwordHash = hashPassword(data.password);
  
  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role,
      photoUrl: data.photoUrl,
      isActive: data.isActive,
    },
  });
}

export async function updateUser(id: string, data: UpdateUserFormValues) {
  const updateData: any = {
    name: data.name,
    email: data.email,
    role: data.role,
    photoUrl: data.photoUrl,
    isActive: data.isActive,
  };

  if (data.password) {
    updateData.passwordHash = hashPassword(data.password);
  }

  return prisma.user.update({
    where: { id },
    data: updateData,
  });
}

export async function deleteUser(id: string) {
  // Check if it's the last super admin
  const superAdminCount = await prisma.user.count({
    where: { role: UserRole.SUPER_ADMIN },
  });

  const userToDelete = await prisma.user.findUnique({
    where: { id },
    select: { role: true },
  });

  if (userToDelete?.role === UserRole.SUPER_ADMIN && superAdminCount <= 1) {
    throw new Error("Tidak bisa menghapus SUPER_ADMIN terakhir.");
  }

  return prisma.user.delete({
    where: { id },
  });
}

import { Metadata } from "next";
import { redirect } from "next/navigation";
import { UserRole } from "@prisma/client";

import { getAdminSession } from "@/lib/auth-session";
import { getUsers } from "@/services/user-service";
import UserManagement from "./user-management";

export const metadata: Metadata = {
  title: "User Management | Joglo Attendance",
};

export default async function UsersPage() {
  const session = await getAdminSession();

  // Hanya SUPER_ADMIN yang boleh akses
  if (!session || session.role !== UserRole.SUPER_ADMIN) {
    redirect("/dashboard");
  }

  const users = await getUsers();

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">User Management</h1>
        <p className="mt-1 text-sm text-slate-500">
          Kelola akses admin, leader, dan super admin aplikasi.
        </p>
      </header>

      <UserManagement users={users} />
    </section>
  );
}

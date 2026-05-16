import { getDepartmentList } from "@/services/department-service";

import { DepartmentManagement } from "./department-management";

export default async function DepartemenPage() {
  const departments = await getDepartmentList();

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Departemen</h1>
        <p className="mt-1 text-sm text-slate-500">Kelola data departemen untuk operasional absensi.</p>
      </header>

      <DepartmentManagement departments={departments} />
    </section>
  );
}

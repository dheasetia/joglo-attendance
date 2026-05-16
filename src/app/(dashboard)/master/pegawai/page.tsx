import {
  getActiveAttendanceGroupOptions,
  getActiveDepartmentOptions,
  getEmployeeList,
} from "@/services/employee-service";

import { EmployeeManagement } from "./employee-management";

export default async function PegawaiPage() {
  const [employees, departments, attendanceGroups] = await Promise.all([
    getEmployeeList(),
    getActiveDepartmentOptions(),
    getActiveAttendanceGroupOptions(),
  ]);

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Pegawai</h1>
        <p className="mt-1 text-sm text-slate-500">Kelola data pegawai untuk kebutuhan operasional absensi.</p>
      </header>

      <EmployeeManagement
        employees={employees}
        departments={departments}
        attendanceGroups={attendanceGroups}
      />
    </section>
  );
}

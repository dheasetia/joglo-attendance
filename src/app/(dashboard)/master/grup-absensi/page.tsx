import { getAttendanceGroupList } from "@/services/attendance-group-service";

import { AttendanceGroupManagement } from "./attendance-group-management";

export default async function GrupAbsensiPage() {
  const attendanceGroups = await getAttendanceGroupList();

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Grup Absensi</h1>
        <p className="mt-1 text-sm text-slate-500">Kelola aturan jadwal absensi untuk operasional harian.</p>
      </header>

      <AttendanceGroupManagement attendanceGroups={attendanceGroups} />
    </section>
  );
}

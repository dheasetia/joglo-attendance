import {
  getActiveEmployeeOptionsForLeaveRecord,
  getLeaveRecordList,
} from "@/services/leave-record-service";

import { LeaveRecordManagement } from "./leave-record-management";

export default async function IzinSakitCutiPage() {
  const [leaveRecords, employees] = await Promise.all([
    getLeaveRecordList(),
    getActiveEmployeeOptionsForLeaveRecord(),
  ]);

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Izin / Sakit / Cuti</h1>
        <p className="mt-1 text-sm text-slate-500">Kelola data izin, sakit, dan cuti pegawai oleh admin.</p>
      </header>

      <LeaveRecordManagement leaveRecords={leaveRecords} employees={employees} />
    </section>
  );
}

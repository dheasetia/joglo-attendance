import { AttendanceLogResultType } from "@prisma/client";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getAttendanceLogFilterOptions, getAttendanceLogs } from "@/services/attendance-log-service";

type AttendanceLogsPageProps = {
  searchParams?: Promise<{
    date?: string;
    result?: string;
    uid?: string;
    employeeId?: string;
  }>;
};

const attendanceLogResultOptions: { value: AttendanceLogResultType; label: string }[] = [
  { value: AttendanceLogResultType.CHECKIN_ACCEPTED, label: "Check-in Diterima" },
  { value: AttendanceLogResultType.CHECKOUT_ACCEPTED, label: "Check-out Diterima" },
  { value: AttendanceLogResultType.UNKNOWN_CARD, label: "Kartu Tidak Dikenal" },
  { value: AttendanceLogResultType.INACTIVE_CARD, label: "Kartu Nonaktif" },
  { value: AttendanceLogResultType.INACTIVE_EMPLOYEE, label: "Pegawai Nonaktif" },
  { value: AttendanceLogResultType.OUTSIDE_WINDOW, label: "Di Luar Jadwal" },
  { value: AttendanceLogResultType.DUPLICATE_SCAN, label: "Scan Duplikat" },
  { value: AttendanceLogResultType.ERROR, label: "Error" },
];

const attendanceLogResultMap = new Map(attendanceLogResultOptions.map((item) => [item.value, item.label]));

function formatScanTime(dateValue: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(dateValue);
}

function getResultLabel(result: AttendanceLogResultType): string {
  return attendanceLogResultMap.get(result) ?? result;
}

function getResultBadgeClass(result: AttendanceLogResultType): string {
  if (result === AttendanceLogResultType.CHECKIN_ACCEPTED || result === AttendanceLogResultType.CHECKOUT_ACCEPTED) {
    return "bg-emerald-100 text-emerald-700";
  }

  if (result === AttendanceLogResultType.DUPLICATE_SCAN || result === AttendanceLogResultType.OUTSIDE_WINDOW) {
    return "bg-amber-100 text-amber-700";
  }

  if (
    result === AttendanceLogResultType.UNKNOWN_CARD ||
    result === AttendanceLogResultType.INACTIVE_CARD ||
    result === AttendanceLogResultType.INACTIVE_EMPLOYEE ||
    result === AttendanceLogResultType.ERROR
  ) {
    return "bg-rose-100 text-rose-700";
  }

  return "bg-slate-100 text-slate-700";
}

export const dynamic = "force-dynamic";

export default async function AttendanceLogsPage({ searchParams }: AttendanceLogsPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const selectedResult = params?.result as AttendanceLogResultType | undefined;

  const [filterOptions, logs] = await Promise.all([
    getAttendanceLogFilterOptions(),
    getAttendanceLogs({
      date: params?.date,
      result: selectedResult,
      uid: params?.uid,
      employeeId: params?.employeeId,
    }),
  ]);

  return (
    <section className="space-y-5 sm:space-y-6">
      <header className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Attendance Log</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Daftar seluruh log scan RFID untuk kebutuhan monitoring admin.</p>
      </header>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Filter</h2>

        <form method="get" className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <label htmlFor="filter-date" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Tanggal
            </label>
            <input
              id="filter-date"
              name="date"
              type="date"
              defaultValue={params?.date ?? ""}
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-800"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="filter-result" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Result
            </label>
            <select
              id="filter-result"
              name="result"
              defaultValue={params?.result ?? ""}
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-800"
            >
              <option value="">Semua result</option>
              {attendanceLogResultOptions.map((resultOption, index) => (
                <option key={`${resultOption.value}-${index}`} value={resultOption.value}>
                  {resultOption.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="filter-uid" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              UID
            </label>
            <input
              id="filter-uid"
              name="uid"
              type="text"
              defaultValue={params?.uid ?? ""}
              placeholder="Cari UID"
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-800"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="filter-employee-id" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Pegawai
            </label>
            <select
              id="filter-employee-id"
              name="employeeId"
              defaultValue={params?.employeeId ?? ""}
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-800"
            >
              <option value="">Semua pegawai</option>
              {filterOptions.employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2 md:col-span-2 lg:col-span-4">
            <Button type="submit" className="w-auto min-w-36">
              Terapkan Filter
            </Button>
            <Link
              href="/absensi/logs"
              className="inline-flex h-10 min-w-24 items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-900 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-900"
            >
              Reset
            </Link>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Data Log Scan RFID</h2>

        {logs.length === 0 ? (
          <div className="mt-4 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
            Belum ada log scan RFID untuk filter yang dipilih.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Waktu Scan</th>
                  <th className="px-4 py-3">UID</th>
                  <th className="px-4 py-3">Pegawai</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">Admin Pembuka Halaman</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white text-slate-700 dark:divide-slate-800 dark:bg-transparent dark:text-slate-300">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="whitespace-nowrap px-4 py-3.5">{formatScanTime(log.scannedAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900 dark:text-slate-100">{log.uid}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">{log.employeeName ?? "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getResultBadgeClass(log.result)} dark:bg-opacity-20`}
                      >
                        {getResultLabel(log.result)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">{log.message?.trim() ? log.message : "-"}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">{log.kioskAdminName ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}

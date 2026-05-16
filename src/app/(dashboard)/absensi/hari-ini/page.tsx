import { AttendanceStatus } from "@prisma/client";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getAttendanceDailySummary, getAttendanceFilterOptions, getAttendanceList } from "@/services/attendance-service";

type AbsensiHariIniPageProps = {
  searchParams?: Promise<{
    date?: string;
    departmentId?: string;
    attendanceGroupId?: string;
    status?: string;
  }>;
};

const attendanceStatusOptions: { value: AttendanceStatus; label: string }[] = [
  { value: AttendanceStatus.PRESENT, label: "Hadir" },
  { value: AttendanceStatus.LATE, label: "Terlambat" },
  { value: AttendanceStatus.LEAVE, label: "Izin" },
  { value: AttendanceStatus.SICK, label: "Sakit" },
  { value: AttendanceStatus.OFF, label: "Libur" },
  { value: AttendanceStatus.ABSENT, label: "Tidak Hadir" },
];

const attendanceStatusMap = new Map(attendanceStatusOptions.map((item) => [item.value, item.label]));

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(dateValue: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(dateValue);
}

function formatDateTime(dateValue: Date | null): string {
  if (!dateValue) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(dateValue);
}

function formatTimeOnly(timeValue: string): string {
  const [hour = "00", minute = "00"] = timeValue.split(":");

  return `${hour}:${minute}`;
}

function getAttendanceStatusLabel(status: AttendanceStatus): string {
  return attendanceStatusMap.get(status) ?? status;
}

function getAttendanceStatusBadgeClass(status: AttendanceStatus): string {
  if (status === AttendanceStatus.PRESENT) {
    return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
  }

  if (status === AttendanceStatus.LATE) {
    return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
  }

  if (status === AttendanceStatus.ABSENT) {
    return "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400";
  }

  return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400";
}

export const dynamic = "force-dynamic";

export default async function AbsensiHariIniPage({ searchParams }: AbsensiHariIniPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const selectedStatus = params?.status as AttendanceStatus | undefined;
  const selectedDate = params?.date ?? getTodayDateString();

  const [filterOptions, attendances, summary] = await Promise.all([
    getAttendanceFilterOptions(),
    getAttendanceList({
      date: selectedDate,
      departmentId: params?.departmentId,
      attendanceGroupId: params?.attendanceGroupId,
      status: selectedStatus,
    }),
    getAttendanceDailySummary({
      date: selectedDate,
      departmentId: params?.departmentId,
      attendanceGroupId: params?.attendanceGroupId,
    }),
  ]);

  return (
    <section className="space-y-5 sm:space-y-6">
      <header className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Rekap Harian / Absensi Hari Ini</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Pantau ringkasan absensi harian dan detail check-in/check-out pegawai.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Pegawai Aktif</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{summary.totalActiveEmployees}</p>
        </article>
        <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Hadir</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{summary.present}</p>
        </article>
        <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Terlambat</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{summary.late}</p>
        </article>
        <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Izin</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{summary.izin}</p>
        </article>
        <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Sakit</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{summary.sakit}</p>
        </article>
        <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Cuti</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{summary.cuti}</p>
        </article>
        <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:col-span-2 sm:p-5 xl:col-span-1">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Belum Check-in</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{summary.notCheckedIn}</p>
        </article>
      </section>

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
              defaultValue={selectedDate}
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-800"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="filter-department-id" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Departemen
            </label>
            <select
              id="filter-department-id"
              name="departmentId"
              defaultValue={params?.departmentId ?? ""}
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-800"
            >
              <option value="">Semua departemen</option>
              {filterOptions.departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="filter-attendance-group-id" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Grup Absensi
            </label>
            <select
              id="filter-attendance-group-id"
              name="attendanceGroupId"
              defaultValue={params?.attendanceGroupId ?? ""}
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-800"
            >
              <option value="">Semua grup absensi</option>
              {filterOptions.attendanceGroups.map((attendanceGroup) => (
                <option key={attendanceGroup.id} value={attendanceGroup.id}>
                  {attendanceGroup.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="filter-status" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Status
            </label>
            <select
              id="filter-status"
              name="status"
              defaultValue={params?.status ?? ""}
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-800"
            >
              <option value="">Semua status</option>
              {attendanceStatusOptions.map((statusOption) => (
                <option key={statusOption.value} value={statusOption.value}>
                  {statusOption.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2 md:col-span-2 lg:col-span-4">
            <Button type="submit" className="w-auto min-w-36">
              Terapkan Filter
            </Button>
            <Link
              href="/absensi/hari-ini"
              className="inline-flex h-10 min-w-24 items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-900 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-900"
            >
              Reset
            </Link>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Data Rekap Harian</h2>

        {attendances.length === 0 ? (
          <div className="mt-4 rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
            Belum ada data absensi untuk filter yang dipilih.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Nama Pegawai</th>
                  <th className="px-4 py-3">Departemen</th>
                  <th className="px-4 py-3">Grup Absensi</th>
                  <th className="px-4 py-3 text-center">Jadwal Masuk</th>
                  <th className="px-4 py-3 text-center">Check-in</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Terlambat (m)</th>
                  <th className="px-4 py-3 text-center">Jadwal Pulang</th>
                  <th className="px-4 py-3 text-center">Check-out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white text-slate-700 dark:divide-slate-800 dark:bg-transparent dark:text-slate-300">
                {attendances.map((attendance) => (
                  <tr key={attendance.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900 dark:text-slate-100">{attendance.employeeName}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">{attendance.departmentName}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">{attendance.attendanceGroupName}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">{formatTimeOnly(attendance.scheduledCheckInTime)}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">{formatDateTime(attendance.checkInAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getAttendanceStatusBadgeClass(attendance.status)} dark:bg-opacity-20`}
                      >
                        {getAttendanceStatusLabel(attendance.status)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">{attendance.lateMinutes}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">{formatTimeOnly(attendance.scheduledCheckOutTime)}</td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">{formatDateTime(attendance.checkOutAt)}</td>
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

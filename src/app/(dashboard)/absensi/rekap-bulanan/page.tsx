import { getAttendanceFilterOptions } from "@/services/attendance-service";
import { getMonthlyAttendanceReport } from "@/services/monthly-attendance-report-service";

type RekapBulananPageProps = {
  searchParams?: Promise<{
    month?: string;
    year?: string;
    departmentId?: string;
    attendanceGroupId?: string;
  }>;
};

const MONTH_OPTIONS = [
  { value: 1, label: "Januari" },
  { value: 2, label: "Februari" },
  { value: 3, label: "Maret" },
  { value: 4, label: "April" },
  { value: 5, label: "Mei" },
  { value: 6, label: "Juni" },
  { value: 7, label: "Juli" },
  { value: 8, label: "Agustus" },
  { value: 9, label: "September" },
  { value: 10, label: "Oktober" },
  { value: 11, label: "November" },
  { value: 12, label: "Desember" },
] as const;

function getCurrentMonth(): number {
  return new Date().getMonth() + 1;
}

function getCurrentYear(): number {
  return new Date().getFullYear();
}

function getYearOptions(selectedYear: number): number[] {
  const currentYear = getCurrentYear();
  const startYear = Math.min(selectedYear, currentYear) - 2;

  return Array.from({ length: 5 }, (_, index) => startYear + index);
}

function parseMonth(value?: string): number {
  if (!value) {
    return getCurrentMonth();
  }

  const parsedValue = Number(value);

  if (Number.isNaN(parsedValue) || parsedValue < 1 || parsedValue > 12) {
    return getCurrentMonth();
  }

  return parsedValue;
}

function parseYear(value?: string): number {
  if (!value) {
    return getCurrentYear();
  }

  const parsedValue = Number(value);

  if (Number.isNaN(parsedValue) || parsedValue < 2000 || parsedValue > 3000) {
    return getCurrentYear();
  }

  return parsedValue;
}

function buildExportUrl(params: {
  month: number;
  year: number;
  departmentId?: string;
  attendanceGroupId?: string;
}): string {
  const searchParams = new URLSearchParams({
    month: String(params.month),
    year: String(params.year),
  });

  if (params.departmentId) {
    searchParams.set("departmentId", params.departmentId);
  }

  if (params.attendanceGroupId) {
    searchParams.set("attendanceGroupId", params.attendanceGroupId);
  }

  return `/api/attendance/monthly-report/export?${searchParams.toString()}`;
}

export const dynamic = "force-dynamic";

export default async function RekapBulananPage({ searchParams }: RekapBulananPageProps) {
  const params = searchParams ? await searchParams : undefined;
  const selectedMonth = parseMonth(params?.month);
  const selectedYear = parseYear(params?.year);

  const [filterOptions, reportItems] = await Promise.all([
    getAttendanceFilterOptions(),
    getMonthlyAttendanceReport({
      month: selectedMonth,
      year: selectedYear,
      departmentId: params?.departmentId,
      attendanceGroupId: params?.attendanceGroupId,
    }),
  ]);

  const yearOptions = getYearOptions(selectedYear);
  const exportUrl = buildExportUrl({
    month: selectedMonth,
    year: selectedYear,
    departmentId: params?.departmentId,
    attendanceGroupId: params?.attendanceGroupId,
  });

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Rekap Bulanan</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Ringkasan absensi bulanan per pegawai berdasarkan attendance, izin, sakit, cuti, dan alfa.</p>
      </header>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Filter Rekap</h2>

        <form className="mt-4 grid gap-3 md:grid-cols-5" method="get">
          <label className="space-y-1 text-sm text-slate-600 dark:text-slate-300" htmlFor="month">
            <span>Bulan</span>
            <select
              className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-700"
              defaultValue={String(selectedMonth)}
              id="month"
              name="month"
            >
              {MONTH_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-sm text-slate-600 dark:text-slate-300" htmlFor="year">
            <span>Tahun</span>
            <select
              className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-700"
              defaultValue={String(selectedYear)}
              id="year"
              name="year"
            >
              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-sm text-slate-600 dark:text-slate-300" htmlFor="departmentId">
            <span>Departemen</span>
            <select
              className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-700"
              defaultValue={params?.departmentId ?? ""}
              id="departmentId"
              name="departmentId"
            >
              <option value="">Semua Departemen</option>
              {filterOptions.departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-sm text-slate-600 dark:text-slate-300" htmlFor="attendanceGroupId">
            <span>Grup Absensi</span>
            <select
              className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-700"
              defaultValue={params?.attendanceGroupId ?? ""}
              id="attendanceGroupId"
              name="attendanceGroupId"
            >
              <option value="">Semua Grup Absensi</option>
              {filterOptions.attendanceGroups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-end gap-2">
            <button
              className="h-10 rounded-md bg-slate-900 px-4 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-300"
              type="submit"
            >
              Terapkan
            </button>
            <a className="flex h-10 items-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-700 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800" href="/absensi/rekap-bulanan">
              Reset
            </a>
            <a
              className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-md border border-emerald-600 px-4 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-700 dark:text-emerald-500 dark:hover:bg-emerald-950/30"
              href={exportUrl}
            >
              Export Excel
            </a>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Data Rekap Pegawai</h2>

        {reportItems.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Belum ada data rekap untuk filter yang dipilih.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-3 py-2 font-medium">Nama Pegawai</th>
                  <th className="px-3 py-2 font-medium">Departemen</th>
                  <th className="px-3 py-2 font-medium">Grup Absensi</th>
                  <th className="px-3 py-2 font-medium">Sesi Wajib</th>
                  <th className="px-3 py-2 font-medium">Hadir</th>
                  <th className="px-3 py-2 font-medium">Lmbat</th>
                  <th className="px-3 py-2 font-medium">Menit Lmbat</th>
                  <th className="px-3 py-2 font-medium">Izin</th>
                  <th className="px-3 py-2 font-medium">Sakit</th>
                  <th className="px-3 py-2 font-medium">Cuti</th>
                  <th className="px-3 py-2 font-medium">Alfa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {reportItems.map((item) => (
                  <tr className="text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/30 transition-colors" key={`${item.employeeId}-${item.attendanceGroupId}`}>
                    <td className="px-3 py-3">{item.employeeName}</td>
                    <td className="px-3 py-3">{item.departmentName}</td>
                    <td className="px-3 py-3">{item.attendanceGroupName}</td>
                    <td className="px-3 py-3">{item.totalRequiredSessions}</td>
                    <td className="px-3 py-3">{item.present}</td>
                    <td className="px-3 py-3">{item.late}</td>
                    <td className="px-3 py-3">{item.totalLateMinutes}</td>
                    <td className="px-3 py-3">{item.izin}</td>
                    <td className="px-3 py-3">{item.sakit}</td>
                    <td className="px-3 py-3">{item.cuti}</td>
                    <td className="px-3 py-3">{item.alfa}</td>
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

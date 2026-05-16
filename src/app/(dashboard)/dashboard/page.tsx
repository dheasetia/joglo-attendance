import { getDashboardStats } from "@/services/dashboard-service";

type DashboardStatCardProps = {
  label: string;
  value: number;
};

function DashboardStatCard({ label, value }: DashboardStatCardProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100 sm:text-3xl">{value}</p>
    </div>
  );
}

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  const statCards: DashboardStatCardProps[] = [
    { label: "Total pegawai aktif", value: stats.activeEmployees },
    { label: "Total departemen aktif", value: stats.activeDepartments },
    { label: "Total grup absensi aktif", value: stats.activeAttendanceGroups },
    { label: "Total kartu RFID aktif", value: stats.activeRfidCards },
    { label: "Total hadir hari ini", value: stats.presentToday },
    { label: "Total terlambat hari ini", value: stats.lateToday },
    { label: "Total belum check-in hari ini", value: stats.notCheckedInToday },
  ];

  return (
    <section className="space-y-5 sm:space-y-6">
      <header className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Ringkasan operasional absensi hari ini.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => (
          <DashboardStatCard key={card.label} label={card.label} value={card.value} />
        ))}
      </div>
    </section>
  );
}

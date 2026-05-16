import { getActiveEmployeeOptions, getRfidCardList } from "@/services/rfid-card-service";

import { RfidCardManagement } from "./rfid-card-management";

export default async function KartuRfidPage() {
  const [cards, employees] = await Promise.all([getRfidCardList(), getActiveEmployeeOptions()]);

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Kartu RFID</h1>
        <p className="mt-1 text-sm text-slate-500">Kelola data kartu RFID untuk operasional absensi.</p>
      </header>

      <RfidCardManagement cards={cards} employees={employees} />
    </section>
  );
}

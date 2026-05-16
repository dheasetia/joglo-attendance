"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AttendanceGroupListItem } from "@/services/attendance-group-service";

import {
  createAttendanceGroupAction,
  deleteAttendanceGroupAction,
  type AttendanceGroupActionState,
  type AttendanceGroupFormValues,
  updateAttendanceGroupAction,
} from "./actions";

const initialActionState: AttendanceGroupActionState = { success: false };
const PAGE_SIZE = 8;

const DAY_OPTIONS = [
  { value: 1, label: "Senin" },
  { value: 2, label: "Selasa" },
  { value: 3, label: "Rabu" },
  { value: 4, label: "Kamis" },
  { value: 5, label: "Jumat" },
  { value: 6, label: "Sabtu" },
  { value: 0, label: "Ahad" },
] as const;

const defaultFormValues: AttendanceGroupFormValues = {
  name: "",
  checkInStart: "",
  checkInEnd: "",
  startTime: "",
  lateToleranceMinutes: "0",
  endTime: "",
  checkOutStart: "",
  checkOutEnd: "",
  activeDays: [1, 2, 3, 4, 5],
  isOvernightShift: false,
  isActive: true,
  notes: "",
};

type AttendanceGroupManagementProps = {
  attendanceGroups: AttendanceGroupListItem[];
};

function Modal({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-800 dark:bg-slate-900">
        {children}
      </div>
    </div>
  );
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        isActive ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
      }`}
    >
      {isActive ? "Aktif" : "Nonaktif"}
    </span>
  );
}

function Toast({ message }: { message: string }) {
  return (
    <div className="fixed right-4 top-4 z-[60] rounded-md border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950 px-4 py-2 text-sm text-emerald-700 dark:text-emerald-400 shadow-lg">
      {message}
    </div>
  );
}

function AttendanceGroupFormFields({
  mode,
  values,
}: {
  mode: "create" | "edit";
  values: AttendanceGroupFormValues;
}) {
  const selectedActiveDays = values.activeDays.length > 0 ? values.activeDays : [1, 2, 3, 4, 5];

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${mode}-name`}>Nama</Label>
          <Input id={`${mode}-name`} name="name" defaultValue={values.name} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-late-tolerance`}>Toleransi Terlambat (menit)</Label>
          <Input
            id={`${mode}-late-tolerance`}
            name="lateToleranceMinutes"
            type="number"
            min={0}
            defaultValue={values.lateToleranceMinutes}
            required
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor={`${mode}-check-in-start`}>Mulai Check-in</Label>
          <Input id={`${mode}-check-in-start`} name="checkInStart" type="time" defaultValue={values.checkInStart} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-check-in-end`}>Akhir Check-in</Label>
          <Input id={`${mode}-check-in-end`} name="checkInEnd" type="time" defaultValue={values.checkInEnd} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-start-time`}>Jam Masuk</Label>
          <Input id={`${mode}-start-time`} name="startTime" type="time" defaultValue={values.startTime} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-end-time`}>Jam Pulang</Label>
          <Input id={`${mode}-end-time`} name="endTime" type="time" defaultValue={values.endTime} required />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${mode}-check-out-start`}>Mulai Check-out</Label>
          <Input
            id={`${mode}-check-out-start`}
            name="checkOutStart"
            type="time"
            defaultValue={values.checkOutStart}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${mode}-check-out-end`}>Akhir Check-out</Label>
          <Input id={`${mode}-check-out-end`} name="checkOutEnd" type="time" defaultValue={values.checkOutEnd} required />
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-sm font-medium text-slate-900 dark:text-slate-100">Hari Aktif</span>
        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
          {DAY_OPTIONS.map((day) => (
            <label key={`${mode}-day-${day.value}`} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                name="activeDays"
                value={day.value}
                defaultChecked={selectedActiveDays.includes(day.value)}
                className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400 dark:border-slate-800 dark:bg-slate-950"
              />
              <span>{day.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${mode}-notes`}>Catatan</Label>
        <textarea
          id={`${mode}-notes`}
          name="notes"
          defaultValue={values.notes}
          rows={3}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-slate-700 dark:focus:ring-slate-800"
          placeholder="Catatan tambahan (opsional)"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            name="isOvernightShift"
            defaultChecked={values.isOvernightShift}
            className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400 dark:border-slate-800 dark:bg-slate-950"
          />
          <span>Shift Malam</span>
        </label>

        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={values.isActive}
            className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400 dark:border-slate-800 dark:bg-slate-950"
          />
          <span>Status: Aktif</span>
        </label>
      </div>
    </>
  );
}

function toFormValues(group: AttendanceGroupListItem): AttendanceGroupFormValues {
  return {
    name: group.name,
    checkInStart: group.checkInStart,
    checkInEnd: group.checkInEnd,
    startTime: group.startTime,
    lateToleranceMinutes: String(group.lateToleranceMinutes),
    endTime: group.endTime,
    checkOutStart: group.checkOutStart,
    checkOutEnd: group.checkOutEnd,
    activeDays: group.activeDays,
    isOvernightShift: group.isOvernightShift,
    isActive: group.isActive,
    notes: "",
  };
}

export function AttendanceGroupManagement({ attendanceGroups }: AttendanceGroupManagementProps) {
  const router = useRouter();
  const [createState, createFormAction, isCreatePending] = useActionState(createAttendanceGroupAction, initialActionState);
  const [updateState, updateFormAction, isUpdatePending] = useActionState(updateAttendanceGroupAction, initialActionState);
  const [deleteState, deleteFormAction, isDeletePending] = useActionState(deleteAttendanceGroupAction, initialActionState);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<AttendanceGroupListItem | null>(null);
  const [viewingGroup, setViewingGroup] = useState<AttendanceGroupListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AttendanceGroupListItem | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(attendanceGroups.length / PAGE_SIZE));
  const paginatedGroups = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages);
    const startIndex = (safePage - 1) * PAGE_SIZE;
    return attendanceGroups.slice(startIndex, startIndex + PAGE_SIZE);
  }, [attendanceGroups, currentPage, totalPages]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!createState.success) {
      return;
    }

    setIsCreateModalOpen(false);
    setToastMessage("Grup absensi berhasil ditambahkan.");
    router.refresh();
  }, [createState.success, router]);

  useEffect(() => {
    if (!updateState.success) {
      return;
    }

    setEditingGroup(null);
    setToastMessage("Grup absensi berhasil diperbarui.");
    router.refresh();
  }, [updateState.success, router]);

  useEffect(() => {
    if (!deleteState.success) {
      return;
    }

    setDeleteTarget(null);
    setToastMessage("Grup absensi berhasil dihapus.");
    router.refresh();
  }, [deleteState.success, router]);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setToastMessage("");
    }, 2500);

    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  return (
    <div className="space-y-6">
      {toastMessage ? <Toast message={toastMessage} /> : null}

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Daftar Grup Absensi</h2>
          <Button type="button" className="h-9 px-3" style={{maxWidth: '100px'}} onClick={() => setIsCreateModalOpen(true)}>
            Tambah
          </Button>
        </div>

        {attendanceGroups.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Belum ada data grup absensi.</p>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                <thead className="bg-slate-50 text-left text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nama</th>
                    <th className="px-4 py-3 font-medium">Jam Masuk</th>
                    <th className="px-4 py-3 font-medium">Jam Pulang</th>
                    <th className="px-4 py-3 font-medium">Hari Aktif</th>
                    <th className="px-4 py-3 font-medium text-center">Pegawai</th>
                    <th className="px-4 py-3 font-medium text-center">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-transparent">
                  {paginatedGroups.map((attendanceGroup) => (
                    <tr key={attendanceGroup.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{attendanceGroup.name}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{attendanceGroup.startTime}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{attendanceGroup.endTime}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{attendanceGroup.activeDays.length} hari</td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-400">{attendanceGroup.employeeCount}</td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge isActive={attendanceGroup.isActive} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Lihat"
                            onClick={() => setViewingGroup(attendanceGroup)}
                            className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit"
                            onClick={() => setEditingGroup(attendanceGroup)}
                            className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Hapus"
                            onClick={() => setDeleteTarget(attendanceGroup)}
                            disabled={attendanceGroup.employeeCount > 0}
                            className="h-8 w-8 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Hal {Math.min(currentPage, totalPages)} / {totalPages}
              </p>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Halaman pertama"
                  className="h-8 w-8"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage <= 1}
                >
                  <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Halaman sebelumnya"
                  className="h-8 w-8"
                  onClick={() => setCurrentPage((previous) => Math.max(1, previous - 1))}
                  disabled={currentPage <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Halaman berikutnya"
                  className="h-8 w-8"
                  onClick={() => setCurrentPage((previous) => Math.min(totalPages, previous + 1))}
                  disabled={currentPage >= totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Halaman terakhir"
                  className="h-8 w-8"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage >= totalPages}
                >
                  <ChevronsRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      {isCreateModalOpen ? (
        <Modal>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Tambah Grup Absensi</h3>
          <form action={createFormAction} className="mt-4 space-y-4">
            <AttendanceGroupFormFields mode="create" values={createState.formValues ?? defaultFormValues} />

            {createState.errorMessage ? (
              <p className="rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-400">
                {createState.errorMessage}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isCreatePending}>
                {isCreatePending ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}

      {editingGroup ? (
        <Modal>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Edit Grup Absensi</h3>
          <form action={updateFormAction} className="mt-4 space-y-4">
            <input type="hidden" name="attendanceGroupId" value={editingGroup.id} />
            <AttendanceGroupFormFields mode="edit" values={updateState.formValues ?? toFormValues(editingGroup)} />

            {updateState.errorMessage ? (
              <p className="rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-400">
                {updateState.errorMessage}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingGroup(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={isUpdatePending}>
                {isUpdatePending ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </form>
        </Modal>
      ) : null}

      {viewingGroup ? (
        <Modal>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Detail Grup Absensi</h3>
          <div className="mt-4 grid gap-3 text-sm text-slate-700 dark:text-slate-300 md:grid-cols-2">
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Nama:</strong> {viewingGroup.name}
            </p>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Mulai Check-in:</strong> {viewingGroup.checkInStart}
            </p>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Akhir Check-in:</strong> {viewingGroup.checkInEnd}
            </p>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Jam Masuk:</strong> {viewingGroup.startTime}
            </p>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Toleransi Terlambat:</strong> {viewingGroup.lateToleranceMinutes} menit
            </p>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Jam Pulang:</strong> {viewingGroup.endTime}
            </p>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Mulai Check-out:</strong> {viewingGroup.checkOutStart}
            </p>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Akhir Check-out:</strong> {viewingGroup.checkOutEnd}
            </p>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Hari Aktif:</strong>{" "}
              {DAY_OPTIONS.filter((day) => viewingGroup.activeDays.includes(day.value))
                .map((day) => day.label)
                .join(", ")}
            </p>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Shift Malam:</strong> {viewingGroup.isOvernightShift ? "Ya" : "Tidak"}
            </p>
            <div className="flex items-center gap-2">
              <strong className="text-slate-900 dark:text-slate-100">Status:</strong>
              <StatusBadge isActive={viewingGroup.isActive} />
            </div>
            <p>
              <strong className="text-slate-900 dark:text-slate-100">Catatan:</strong> -
            </p>
          </div>

          <div className="mt-6 flex justify-end">
            <Button type="button" variant="outline" onClick={() => setViewingGroup(null)}>
              Tutup
            </Button>
          </div>
        </Modal>
      ) : null}

      {deleteTarget ? (
        <Modal>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Konfirmasi Hapus Grup Absensi</h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Apakah Anda yakin ingin menghapus grup absensi
            <span className="font-medium text-slate-900 dark:text-slate-100"> {deleteTarget.name}</span>?
          </p>

          {deleteState.errorMessage ? (
            <p className="mt-3 rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-400">
              {deleteState.errorMessage}
            </p>
          ) : null}

          <div className="mt-6 grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <form action={deleteFormAction} className="w-full">
              <input type="hidden" name="attendanceGroupId" value={deleteTarget.id} />
              <Button type="submit" variant="destructive" className="w-full" disabled={isDeletePending}>
                {isDeletePending ? "Menghapus..." : "Ya, Hapus"}
              </Button>
            </form>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
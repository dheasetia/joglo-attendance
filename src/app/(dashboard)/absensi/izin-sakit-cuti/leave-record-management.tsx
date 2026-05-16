"use client";

import { LeaveType } from "@prisma/client";
import { useEffect, useMemo, useState, useTransition } from "react";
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
import type { LeaveRecordEmployeeOption, LeaveRecordListItem } from "@/services/leave-record-service";

import {
  createLeaveRecordAction,
  deleteLeaveRecordAction,
  type LeaveRecordActionState,
  type LeaveRecordFormValues,
  updateLeaveRecordAction,
} from "./actions";

const initialActionState: LeaveRecordActionState = { success: false };
const PAGE_SIZE = 10;

type LeaveRecordManagementProps = {
  leaveRecords: LeaveRecordListItem[];
  employees: LeaveRecordEmployeeOption[];
};

function leaveTypeLabel(type: LeaveType): string {
  if (type === LeaveType.IZIN) {
    return "Izin";
  }

  if (type === LeaveType.SAKIT) {
    return "Sakit";
  }

  return "Cuti";
}

function toDateInputValue(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function StatusBadge() {
  return <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-900/30 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">Disetujui</span>;
}

function Toast({ message }: { message: string }) {
  return (
    <div className="fixed right-4 top-4 z-[60] rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-lg">
      {message}
    </div>
  );
}

type LeaveRecordFormProps = {
  formId: string;
  mode: "create" | "edit";
  employees: LeaveRecordEmployeeOption[];
  defaultValues?: LeaveRecordFormValues;
  leaveRecordId?: string;
  errorMessage?: string;
  isPending: boolean;
  onCancel: () => void;
  onSubmit: (formData: FormData) => void;
};

function LeaveRecordForm({
  formId,
  mode,
  employees,
  defaultValues,
  leaveRecordId,
  errorMessage,
  isPending,
  onCancel,
  onSubmit,
}: LeaveRecordFormProps) {
  return (
    <form
      id={formId}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(new FormData(event.currentTarget));
      }}
      className="space-y-4"
    >
      {leaveRecordId ? <input type="hidden" name="leaveRecordId" value={leaveRecordId} /> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${formId}-employee-id`}>Pegawai</Label>
          <select
            id={`${formId}-employee-id`}
            name="employeeId"
            required
            defaultValue={defaultValues?.employeeId ?? ""}
            className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-700"
          >
            <option value="" disabled className="dark:bg-slate-950">
              Pilih pegawai aktif
            </option>
            {employees.map((employee) => (
              <option key={employee.id} value={employee.id} className="dark:bg-slate-950">
                {employee.name} - {employee.departmentName}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${formId}-type`}>Jenis</Label>
          <select
            id={`${formId}-type`}
            name="type"
            required
            defaultValue={defaultValues?.type ?? "IZIN"}
            className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-700"
          >
            <option value="IZIN" className="dark:bg-slate-950">Izin</option>
            <option value="SAKIT" className="dark:bg-slate-950">Sakit</option>
            <option value="CUTI" className="dark:bg-slate-950">Cuti</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${formId}-start-date`}>Tanggal Mulai</Label>
          <Input id={`${formId}-start-date`} name="startDate" type="date" required defaultValue={defaultValues?.startDate ?? ""} />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${formId}-end-date`}>Tanggal Selesai</Label>
          <Input id={`${formId}-end-date`} name="endDate" type="date" required defaultValue={defaultValues?.endDate ?? ""} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${formId}-reason`}>Alasan</Label>
        <textarea
          id={`${formId}-reason`}
          name="reason"
          rows={3}
          defaultValue={defaultValues?.reason ?? ""}
          placeholder="Opsional"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-700"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${formId}-notes`}>Catatan</Label>
        <textarea
          id={`${formId}-notes`}
          name="notes"
          rows={2}
          defaultValue={defaultValues?.notes ?? ""}
          placeholder="Opsional"
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-700"
        />
      </div>

      {errorMessage ? <p className="text-sm text-red-600">{errorMessage}</p> : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
          Batal
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Menyimpan..." : mode === "create" ? "Simpan" : "Simpan Perubahan"}
        </Button>
      </div>
    </form>
  );
}

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(value);
}

function toFormValues(record: LeaveRecordListItem): LeaveRecordFormValues {
  return {
    employeeId: record.employeeId,
    startDate: toDateInputValue(record.startDate),
    endDate: toDateInputValue(record.endDate),
    type: record.type,
    reason: record.reason ?? "",
    notes: record.notes ?? "",
  };
}

export function LeaveRecordManagement({ leaveRecords, employees }: LeaveRecordManagementProps) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingLeaveRecord, setEditingLeaveRecord] = useState<LeaveRecordListItem | null>(null);
  const [viewingLeaveRecord, setViewingLeaveRecord] = useState<LeaveRecordListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LeaveRecordListItem | null>(null);
  const [createState, setCreateState] = useState<LeaveRecordActionState>(initialActionState);
  const [updateState, setUpdateState] = useState<LeaveRecordActionState>(initialActionState);
  const [deleteState, setDeleteState] = useState<LeaveRecordActionState>(initialActionState);
  const [isCreatePending, startCreateTransition] = useTransition();
  const [isUpdatePending, startUpdateTransition] = useTransition();
  const [isDeletePending, startDeleteTransition] = useTransition();

  const totalPages = Math.max(1, Math.ceil(leaveRecords.length / PAGE_SIZE));
  const paginatedLeaveRecords = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return leaveRecords.slice(start, start + PAGE_SIZE);
  }, [currentPage, leaveRecords]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timeout = window.setTimeout(() => setToastMessage(null), 2500);
    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setCreateState(initialActionState);
  };

  const closeEditModal = () => {
    setEditingLeaveRecord(null);
    setUpdateState(initialActionState);
  };

  const closeDeleteModal = () => {
    setDeleteTarget(null);
    setDeleteState(initialActionState);
  };

  const handleCreateSubmit = (formData: FormData) => {
    startCreateTransition(async () => {
      const result = await createLeaveRecordAction(initialActionState, formData);
      setCreateState(result);

      if (!result.success) {
        return;
      }

      closeCreateModal();
      setToastMessage("Data izin/sakit/cuti berhasil ditambahkan.");
      router.refresh();
    });
  };

  const handleUpdateSubmit = (formData: FormData) => {
    startUpdateTransition(async () => {
      const result = await updateLeaveRecordAction(formData);
      setUpdateState(result);

      if (!result.success) {
        return;
      }

      closeEditModal();
      setToastMessage("Data izin/sakit/cuti berhasil diperbarui.");
      router.refresh();
    });
  };

  const handleDeleteSubmit = (formData: FormData) => {
    startDeleteTransition(async () => {
      const result = await deleteLeaveRecordAction(formData);
      setDeleteState(result);

      if (!result.success) {
        return;
      }

      closeDeleteModal();
      setToastMessage("Data izin/sakit/cuti berhasil dihapus.");
      router.refresh();
    });
  };

  const createValues = createState.formValues;

  return (
    <div className="space-y-6">
      {toastMessage ? <Toast message={toastMessage} /> : null}

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Daftar Izin / Sakit / Cuti</h2>
          <Button type="button" className="h-9 px-3" style={{ maxWidth: "100px" }} onClick={() => setIsCreateModalOpen(true)}>
            Tambah
          </Button>
        </div>

        {leaveRecords.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Belum ada data izin/sakit/cuti.</p>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                <thead className="bg-slate-50 text-left text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nama Pegawai</th>
                    <th className="px-4 py-3 font-medium text-center">Departemen</th>
                    <th className="px-4 py-3 font-medium text-center">Jenis</th>
                    <th className="px-4 py-3 font-medium text-center">Tanggal Mulai</th>
                    <th className="px-4 py-3 font-medium text-center">Tanggal Selesai</th>
                    <th className="px-4 py-3 font-medium text-center">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-transparent">
                  {paginatedLeaveRecords.map((leaveRecord) => (
                    <tr key={leaveRecord.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{leaveRecord.employeeName}</td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-400">{leaveRecord.departmentName}</td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-400">{leaveTypeLabel(leaveRecord.type)}</td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-400">{formatDate(leaveRecord.startDate)}</td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-400">{formatDate(leaveRecord.endDate)}</td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Lihat"
                            onClick={() => setViewingLeaveRecord(leaveRecord)}
                            className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit"
                            onClick={() => setEditingLeaveRecord(leaveRecord)}
                            className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Hapus"
                            onClick={() => setDeleteTarget(leaveRecord)}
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

            <div className="mt-4 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
              <p>
                Hal {currentPage} / {totalPages}
              </p>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Halaman pertama"
                  className="h-8 w-8"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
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
                  disabled={currentPage === 1}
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
                  disabled={currentPage === totalPages}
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
                  disabled={currentPage === totalPages}
                >
                  <ChevronsRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      {isCreateModalOpen ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-lg bg-white p-5 shadow-xl dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Tambah Izin / Sakit / Cuti</h3>
            <div className="mt-4">
              <LeaveRecordForm
                formId="create-leave-record"
                mode="create"
                employees={employees}
                defaultValues={createValues}
                errorMessage={createState.errorMessage}
                isPending={isCreatePending}
                onCancel={closeCreateModal}
                onSubmit={handleCreateSubmit}
              />
            </div>
          </div>
        </div>
      ) : null}

      {editingLeaveRecord ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-lg bg-white p-5 shadow-xl dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Edit Izin / Sakit / Cuti</h3>
            <div className="mt-4">
              <LeaveRecordForm
                formId={`edit-leave-record-${editingLeaveRecord.id}`}
                mode="edit"
                employees={employees}
                leaveRecordId={editingLeaveRecord.id}
                defaultValues={toFormValues(editingLeaveRecord)}
                errorMessage={updateState.errorMessage}
                isPending={isUpdatePending}
                onCancel={closeEditModal}
                onSubmit={handleUpdateSubmit}
              />
            </div>
          </div>
        </div>
      ) : null}

      {viewingLeaveRecord ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-lg bg-white p-5 shadow-xl dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Detail Izin / Sakit / Cuti</h3>

            <dl className="mt-4 space-y-4 text-sm">
              <div className="grid grid-cols-3 gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Nama Pegawai</dt>
                <dd className="col-span-2 font-medium text-slate-900 dark:text-slate-100">{viewingLeaveRecord.employeeName}</dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Departemen</dt>
                <dd className="col-span-2 font-medium text-slate-900 dark:text-slate-100">{viewingLeaveRecord.departmentName}</dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Jenis</dt>
                <dd className="col-span-2 font-medium text-slate-900 dark:text-slate-100">{leaveTypeLabel(viewingLeaveRecord.type)}</dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Periode</dt>
                <dd className="col-span-2 font-medium text-slate-900 dark:text-slate-100">
                  {formatDate(viewingLeaveRecord.startDate)} - {formatDate(viewingLeaveRecord.endDate)}
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                <dd className="col-span-2">
                  <StatusBadge />
                </dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Alasan</dt>
                <dd className="col-span-2 font-medium text-slate-900 dark:text-slate-100">{viewingLeaveRecord.reason ?? "-"}</dd>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <dt className="text-slate-500 dark:text-slate-400">Catatan</dt>
                <dd className="col-span-2 font-medium text-slate-900 dark:text-slate-100">{viewingLeaveRecord.notes ?? "-"}</dd>
              </div>
            </dl>

            <div className="mt-8 flex justify-end">
              <Button type="button" variant="outline" onClick={() => setViewingLeaveRecord(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Konfirmasi Hapus</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Hapus data izin/sakit/cuti untuk <span className="font-medium text-slate-900 dark:text-slate-100">{deleteTarget.employeeName}</span>?
            </p>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                handleDeleteSubmit(new FormData(event.currentTarget));
              }}
              className="mt-6 grid grid-cols-2 gap-3"
            >
              <input type="hidden" name="leaveRecordId" value={deleteTarget.id} />
              <Button type="button" variant="outline" className="w-full" onClick={closeDeleteModal}>
                Batal
              </Button>
              <Button type="submit" variant="destructive" className="w-full" disabled={isDeletePending}>
                {isDeletePending ? "Menghapus..." : "Ya, Hapus"}
              </Button>
            </form>
            {deleteState.errorMessage ? <p className="mt-3 text-sm text-red-600 dark:text-red-400">{deleteState.errorMessage}</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

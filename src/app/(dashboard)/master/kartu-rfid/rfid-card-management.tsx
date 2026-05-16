"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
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
import type { RfidCardEmployeeOption, RfidCardListItem } from "@/services/rfid-card-service";

import {
  createRfidCardAction,
  deleteRfidCardAction,
  type RfidCardActionState,
  updateRfidCardAction,
} from "./actions";

const initialActionState: RfidCardActionState = { success: false };
const PAGE_SIZE = 8;

type RfidCardManagementProps = {
  cards: RfidCardListItem[];
  employees: RfidCardEmployeeOption[];
};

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
    <div className="fixed right-4 top-4 z-[60] rounded-md border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400 shadow-lg">
      {message}
    </div>
  );
}

function toDateTimeLocalValue(value: Date | null): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);

  return localDate.toISOString().slice(0, 16);
}

function formatDateTime(value: Date | null): string {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function RfidCardForm({
  formId,
  card,
  employees,
  isSubmitting,
  submitLabel,
  onCancel,
  errorMessage,
}: {
  formId: string;
  card?: RfidCardListItem;
  employees: RfidCardEmployeeOption[];
  isSubmitting: boolean;
  submitLabel: string;
  onCancel?: () => void;
  errorMessage?: string;
}) {
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${formId}-uid`}>UID</Label>
          <Input id={`${formId}-uid`} name="uid" required placeholder="Masukkan UID kartu" defaultValue={card?.uid ?? ""} />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${formId}-employee-id`}>Pegawai</Label>
          <select
            id={`${formId}-employee-id`}
            name="employeeId"
            required
            className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus-visible:ring-slate-700"
            defaultValue={card?.employeeId ?? ""}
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
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${formId}-issued-at`}>Tanggal Terbit</Label>
          <Input
            id={`${formId}-issued-at`}
            name="issuedAt"
            type="datetime-local"
            required
            defaultValue={toDateTimeLocalValue(card?.issuedAt ?? new Date())}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${formId}-disabled-at`}>Tanggal Nonaktif</Label>
          <Input
            id={`${formId}-disabled-at`}
            name="disabledAt"
            type="datetime-local"
            defaultValue={toDateTimeLocalValue(card?.disabledAt ?? null)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${formId}-notes`}>Catatan</Label>
        <Input id={`${formId}-notes`} name="notes" placeholder="Opsional" defaultValue={card?.notes ?? ""} />
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={card?.isActive ?? true}
          className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400 dark:border-slate-800 dark:bg-slate-950"
        />
        <span>Status: Aktif</span>
      </label>

      {errorMessage ? (
        <p className="rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-400">{errorMessage}</p>
      ) : null}

      {employees.length === 0 ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
          Belum ada pegawai aktif. Aktifkan atau buat pegawai terlebih dahulu.
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Batal
          </Button>
        ) : null}
        <Button type="submit" disabled={isSubmitting || employees.length === 0}>
          {submitLabel}
        </Button>
      </div>
    </>
  );
}

export function RfidCardManagement({ cards, employees }: RfidCardManagementProps) {
  const router = useRouter();
  const [createState, createFormAction, isCreatePending] = useActionState(createRfidCardAction, initialActionState);
  const [isMutating, startTransition] = useTransition();
  const [manageDialogState, setManageDialogState] = useState<
    | { mode: "closed" }
    | { mode: "create" }
    | { mode: "edit"; card: RfidCardListItem }
    | { mode: "view"; card: RfidCardListItem }
  >({ mode: "closed" });
  const [deleteDialogState, setDeleteDialogState] = useState<{ isOpen: boolean; card?: RfidCardListItem }>({
    isOpen: false,
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
  const paginatedCards = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;

    return cards.slice(start, start + PAGE_SIZE);
  }, [cards, page]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  useEffect(() => {
    if (!createState.success) {
      return;
    }

    setManageDialogState({ mode: "closed" });
    setToastMessage("Kartu RFID berhasil ditambahkan.");
    router.refresh();
  }, [createState.success, router]);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setToastMessage(null);
    }, 2500);

    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  const closeManageDialog = () => {
    setManageDialogState({ mode: "closed" });
    setActionError(null);
  };

  const closeDeleteDialog = () => {
    setDeleteDialogState({ isOpen: false });
    setActionError(null);
  };

  const handleUpdate = (formData: FormData) => {
    setActionError(null);
    startTransition(async () => {
      const result = await updateRfidCardAction(formData);
      if (!result.success) {
        setActionError(result.errorMessage ?? "Gagal memperbarui kartu RFID.");
        return;
      }

      closeManageDialog();
      setToastMessage("Kartu RFID berhasil diperbarui.");
      router.refresh();
    });
  };

  const handleDelete = (formData: FormData) => {
    setActionError(null);
    startTransition(async () => {
      const result = await deleteRfidCardAction(formData);
      if (!result.success) {
        setActionError(result.errorMessage ?? "Gagal menghapus kartu RFID.");
        return;
      }

      closeDeleteDialog();
      setToastMessage("Kartu RFID berhasil dihapus.");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      {toastMessage ? <Toast message={toastMessage} /> : null}

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Daftar Kartu RFID</h2>
          <Button
            type="button"
            className="h-9 w-auto max-w-[100px] px-3"
            onClick={() => {
              setActionError(null);
              setManageDialogState({ mode: "create" });
            }}
          >
            Tambah
          </Button>
        </div>

        {cards.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Belum ada data kartu RFID.</p>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                <thead className="bg-slate-50 text-left text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">UID</th>
                    <th className="px-4 py-3 font-medium">Nama Pegawai</th>
                    <th className="px-4 py-3 font-medium text-center">Departemen</th>
                    <th className="px-4 py-3 font-medium text-center">Status</th>
                    <th className="px-4 py-3 font-medium">Issued At</th>
                    <th className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-transparent">
                  {paginatedCards.map((card) => (
                    <tr key={card.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{card.uid}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{card.employeeName}</td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-400">{card.departmentName}</td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge isActive={card.isActive} />
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{formatDateTime(card.issuedAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Lihat"
                            onClick={() => {
                              setActionError(null);
                              setManageDialogState({ mode: "view", card });
                            }}
                            className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit"
                            onClick={() => {
                              setActionError(null);
                              setManageDialogState({ mode: "edit", card });
                            }}
                            className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Hapus"
                            onClick={() => {
                              setActionError(null);
                              setDeleteDialogState({ isOpen: true, card });
                            }}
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
                Hal {page} / {totalPages}
              </p>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Halaman pertama"
                  className="h-8 w-8"
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                >
                  <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Halaman sebelumnya"
                  className="h-8 w-8"
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Halaman berikutnya"
                  className="h-8 w-8"
                  onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={page === totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Halaman terakhir"
                  className="h-8 w-8"
                  onClick={() => setPage(totalPages)}
                  disabled={page === totalPages}
                >
                  <ChevronsRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      {manageDialogState.mode === "create" ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-lg bg-white p-5 shadow-lg dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Tambah Kartu RFID</h3>
            <form action={createFormAction} className="mt-4 space-y-4">
              <RfidCardForm
                formId="create"
                employees={employees}
                isSubmitting={isCreatePending}
                submitLabel={isCreatePending ? "Menyimpan..." : "Simpan"}
                onCancel={closeManageDialog}
                errorMessage={createState.errorMessage ?? actionError ?? undefined}
              />
            </form>
          </div>
        </div>
      ) : null}

      {manageDialogState.mode === "edit" ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-lg bg-white p-5 shadow-lg dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Edit Kartu RFID</h3>
            <form action={handleUpdate} className="mt-4 space-y-4">
              <input type="hidden" name="rfidCardId" value={manageDialogState.card.id} />
              <RfidCardForm
                formId={`edit-${manageDialogState.card.id}`}
                card={manageDialogState.card}
                employees={employees}
                isSubmitting={isMutating}
                submitLabel={isMutating ? "Menyimpan..." : "Simpan Perubahan"}
                errorMessage={actionError ?? undefined}
              />
            </form>
            <div className="mt-4 flex justify-end">
              <Button type="button" variant="outline" onClick={closeManageDialog}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {manageDialogState.mode === "view" ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-lg bg-white p-5 shadow-lg dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Detail Kartu RFID</h3>
            <div className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <p>
                UID: <strong className="text-slate-900 dark:text-slate-100">{manageDialogState.card.uid}</strong>
              </p>
              <p>
                Pegawai: <strong className="text-slate-900 dark:text-slate-100">{manageDialogState.card.employeeName}</strong>
              </p>
              <p>
                Departemen: <strong className="text-slate-900 dark:text-slate-100">{manageDialogState.card.departmentName}</strong>
              </p>
              <div className="flex items-center gap-2">
                <span>Status:</span>
                <StatusBadge isActive={manageDialogState.card.isActive} />
              </div>
              <p>
                Issued At: <strong className="text-slate-900 dark:text-slate-100">{formatDateTime(manageDialogState.card.issuedAt)}</strong>
              </p>
              {manageDialogState.card.disabledAt && (
                <p>
                  Disabled At: <strong className="text-slate-900 dark:text-slate-100">{formatDateTime(manageDialogState.card.disabledAt)}</strong>
                </p>
              )}
              {manageDialogState.card.notes && (
                <p>
                  Catatan: <strong className="text-slate-900 dark:text-slate-100">{manageDialogState.card.notes}</strong>
                </p>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <Button type="button" variant="outline" onClick={closeManageDialog}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteDialogState.isOpen && deleteDialogState.card ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-lg dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Konfirmasi Hapus</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Yakin ingin menghapus kartu RFID <strong>{deleteDialogState.card.uid}</strong>?
            </p>
            {actionError ? (
              <p className="mt-3 rounded-md border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-400">{actionError}</p>
            ) : null}
            <form action={handleDelete} className="mt-6">
              <input type="hidden" name="rfidCardId" value={deleteDialogState.card.id} />
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="outline" className="w-full" onClick={closeDeleteDialog}>
                  Batal
                </Button>
                <Button type="submit" variant="destructive" className="w-full" disabled={isMutating}>
                  {isMutating ? "Menghapus..." : "Ya, Hapus"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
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
import type { DepartmentListItem } from "@/services/department-service";

import {
  createDepartmentAction,
  deleteDepartmentAction,
  type DepartmentActionState,
  updateDepartmentAction,
} from "./actions";

const initialActionState: DepartmentActionState = { success: false };
const PAGE_SIZE = 8;

type DepartmentManagementProps = {
  departments: DepartmentListItem[];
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

export function DepartmentManagement({ departments }: DepartmentManagementProps) {
  const router = useRouter();
  const [createState, setCreateState] = useState<DepartmentActionState>(initialActionState);
  const [updateState, setUpdateState] = useState<DepartmentActionState>(initialActionState);
  const [deleteState, setDeleteState] = useState<DepartmentActionState>(initialActionState);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [manageDialogState, setManageDialogState] = useState<
    | { mode: "closed" }
    | { mode: "create" }
    | { mode: "edit"; department: DepartmentListItem }
    | { mode: "view"; department: DepartmentListItem }
  >({ mode: "closed" });
  const [deleteDialogState, setDeleteDialogState] = useState<{
    isOpen: boolean;
    departmentId: string;
    departmentName: string;
    employeeCount: number;
  }>({
    isOpen: false,
    departmentId: "",
    departmentName: "",
    employeeCount: 0,
  });
  const [page, setPage] = useState(1);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(departments.length / PAGE_SIZE));
  const paginatedDepartments = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;

    return departments.slice(start, start + PAGE_SIZE);
  }, [departments, page]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const handleCreateSubmit = async (formData: FormData) => {
    setIsSubmitting(true);
    try {
      const result = await createDepartmentAction(createState, formData);
      setCreateState(result);

      if (result.success) {
        setManageDialogState({ mode: "closed" });
        setToastMessage("Departemen berhasil ditambahkan.");
        router.refresh();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateSubmit = async (formData: FormData) => {
    setIsSubmitting(true);
    try {
      const result = await updateDepartmentAction(updateState, formData);
      setUpdateState(result);

      if (result.success) {
        setManageDialogState({ mode: "closed" });
        setToastMessage("Departemen berhasil diperbarui.");
        router.refresh();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSubmit = async (formData: FormData) => {
    setIsSubmitting(true);
    try {
      const result = await deleteDepartmentAction(deleteState, formData);
      setDeleteState(result);

      if (result.success) {
        closeDeleteDialog();
        setToastMessage("Departemen berhasil dihapus.");
        router.refresh();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!toastMessage) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setToastMessage(null);
    }, 2500);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [toastMessage]);

  const openDeleteDialog = (departmentId: string, departmentName: string, employeeCount: number) => {
    setDeleteDialogState({
      isOpen: true,
      departmentId,
      departmentName,
      employeeCount,
    });
  };

  const closeDeleteDialog = () => {
    setDeleteDialogState({
      isOpen: false,
      departmentId: "",
      departmentName: "",
      employeeCount: 0,
    });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Daftar Departemen</h2>
          <Button type="button" className="h-9 w-auto max-w-[100px] px-3" onClick={() => setManageDialogState({ mode: "create" })}>
            Tambah
          </Button>
        </div>

        {departments.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Belum ada data departemen.</p>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                <thead className="bg-slate-50 text-left text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-medium">Nama</th>
                    <th className="px-3 py-2 font-medium">Keterangan</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium text-center">Pegawai</th>
                    <th className="px-3 py-2 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-transparent">
                  {paginatedDepartments.map((department) => (
                    <tr key={department.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-100">{department.name}</td>
                      <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{department.description ?? "-"}</td>
                      <td className="px-3 py-2">
                        <StatusBadge isActive={department.isActive} />
                      </td>
                      <td className="px-3 py-2 text-center text-slate-700 dark:text-slate-300">{department.employeeCount}</td>
                      <td className="px-3 py-2">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Lihat"
                            onClick={() => setManageDialogState({ mode: "view", department })}
                            className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit"
                            onClick={() => setManageDialogState({ mode: "edit", department })}
                            className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={
                              department.employeeCount > 0
                                ? "Sudah dipakai pegawai"
                                : "Hapus"
                            }
                            onClick={() => openDeleteDialog(department.id, department.name, department.employeeCount)}
                            disabled={department.employeeCount > 0}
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

            <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
              <span>
                Hal {page} / {totalPages}
              </span>
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="outline"
                  title="Halaman pertama"
                  className="h-9 w-9 px-0"
                  onClick={() => setPage(1)}
                  disabled={page <= 1}
                >
                  <ChevronsLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  title="Halaman sebelumnya"
                  className="h-9 w-9 px-0"
                  onClick={() => setPage((current) => current - 1)}
                  disabled={page <= 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  title="Halaman berikutnya"
                  className="h-9 w-9 px-0"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={page >= totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  title="Halaman terakhir"
                  className="h-9 w-9 px-0"
                  onClick={() => setPage(totalPages)}
                  disabled={page >= totalPages}
                >
                  <ChevronsRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </section>

      {manageDialogState.mode === "create" || manageDialogState.mode === "edit" ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {manageDialogState.mode === "create" ? "Tambah Departemen" : "Edit Departemen"}
            </h3>

            <form
              action={manageDialogState.mode === "create" ? handleCreateSubmit : handleUpdateSubmit}
              className="mt-4 space-y-4"
            >
              {manageDialogState.mode === "edit" ? (
                <input type="hidden" name="departmentId" value={manageDialogState.department.id} />
              ) : null}

              <div className="space-y-2">
                <Label htmlFor={`${manageDialogState.mode}-name`}>Nama</Label>
                <Input
                  id={`${manageDialogState.mode}-name`}
                  name="name"
                  defaultValue={manageDialogState.mode === "edit" ? manageDialogState.department.name : ""}
                  maxLength={100}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`${manageDialogState.mode}-description`}>Keterangan</Label>
                <Input
                  id={`${manageDialogState.mode}-description`}
                  name="description"
                  defaultValue={manageDialogState.mode === "edit" ? (manageDialogState.department.description ?? "") : ""}
                  maxLength={500}
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={manageDialogState.mode === "edit" ? manageDialogState.department.isActive : true}
                  className="h-4 w-4 rounded border-slate-300 dark:border-slate-800 dark:bg-slate-950"
                />
                <span>Status aktif</span>
              </label>

              {(manageDialogState.mode === "create" ? createState.errorMessage : updateState.errorMessage) ? (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {manageDialogState.mode === "create" ? createState.errorMessage : updateState.errorMessage}
                </p>
              ) : null}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setManageDialogState({ mode: "closed" })} disabled={isSubmitting}>
                  Batal
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {manageDialogState.mode === "create"
                    ? isSubmitting
                      ? "Menyimpan..."
                      : "Simpan"
                    : isSubmitting
                      ? "Menyimpan..."
                      : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {manageDialogState.mode === "view" ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Detail Departemen</h3>
            <div className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <p>
                Nama: <strong className="text-slate-900 dark:text-slate-100">{manageDialogState.department.name}</strong>
              </p>
              <p>
                Keterangan: <strong className="text-slate-900 dark:text-slate-100">{manageDialogState.department.description ?? "-"}</strong>
              </p>
              <div className="flex items-center gap-2">
                <span>Status:</span>
                <StatusBadge isActive={manageDialogState.department.isActive} />
              </div>
              <p>
                Dipakai pegawai: <strong className="text-slate-900 dark:text-slate-100">{manageDialogState.department.employeeCount}</strong>
              </p>
            </div>
            <div className="mt-6 flex justify-end">
              <Button type="button" variant="outline" onClick={() => setManageDialogState({ mode: "closed" })}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteDialogState.isOpen ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">Konfirmasi Hapus Departemen</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Apakah Anda yakin ingin menghapus departemen
              <span className="font-medium text-slate-900 dark:text-slate-100"> {deleteDialogState.departmentName}</span>?
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" onClick={closeDeleteDialog} className="w-full" disabled={isSubmitting}>
                Batal
              </Button>
              <form action={handleDeleteSubmit} className="w-full">
                <input type="hidden" name="departmentId" value={deleteDialogState.departmentId} />
                <Button type="submit" variant="destructive" className="w-full" disabled={isSubmitting || deleteDialogState.employeeCount > 0}>
                  {isSubmitting ? "Menghapus..." : "Ya, Hapus"}
                </Button>
              </form>
            </div>

            {deleteDialogState.employeeCount > 0 ? (
              <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
                Departemen ini sudah dipakai pegawai, jadi tidak bisa dihapus.
              </p>
            ) : null}

            {deleteState.errorMessage ? (
              <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {deleteState.errorMessage}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {toastMessage ? (
        <div className="fixed right-4 top-4 z-[60] rounded-md border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950 px-4 py-2 text-sm text-emerald-700 dark:text-emerald-400 shadow-lg">
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
}
"use client";

import { useMemo, useState, type ChangeEvent } from "react";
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
import type { EmployeeFormOption, EmployeeListItem } from "@/services/employee-service";

import {
  createEmployeeAction,
  deleteEmployeeAction,
  updateEmployeeAction,
} from "./actions";

const ITEMS_PER_PAGE = 10;

type EmployeeManagementProps = {
  employees: EmployeeListItem[];
  departments: EmployeeFormOption[];
  attendanceGroups: EmployeeFormOption[];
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

function EmployeePhotoPreview({ photoUrl, name }: { photoUrl: string | null; name?: string }) {
  if (photoUrl) {
    return <img src={photoUrl} alt={name ?? "Foto pegawai"} className="h-20 w-20 rounded-full object-cover ring-2 ring-slate-100 dark:ring-slate-800" />;
  }

  return (
    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-200 text-lg font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
      {name?.slice(0, 1).toUpperCase() ?? "?"}
    </div>
  );
}

type ToastState = {
  type: "success" | "error";
  message: string;
};

type DeleteDialogState = {
  isOpen: boolean;
  employeeId: string;
  employeeName: string;
};

type ManageDialogState = {
  isOpen: boolean;
  employee: EmployeeListItem | null;
};

type ViewDialogState = {
  isOpen: boolean;
  employee: EmployeeListItem | null;
};

function getAttendanceGroupsSummary(employee: EmployeeListItem): string {
  if (employee.activeAttendanceGroups.length === 0) {
    return "-";
  }

  if (employee.activeAttendanceGroups.length <= 2) {
    return employee.activeAttendanceGroups.map((group) => group.name).join(", ");
  }

  return `${employee.activeAttendanceGroups.length} grup aktif`;
}

export function EmployeeManagement({ employees, departments, attendanceGroups }: EmployeeManagementProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [manageDialogState, setManageDialogState] = useState<ManageDialogState>({
    isOpen: false,
    employee: null,
  });
  const [viewDialogState, setViewDialogState] = useState<ViewDialogState>({
    isOpen: false,
    employee: null,
  });
  const [deleteDialogState, setDeleteDialogState] = useState<DeleteDialogState>({
    isOpen: false,
    employeeId: "",
    employeeName: "",
  });
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);
  const [isSubmittingDelete, setIsSubmittingDelete] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [createPhotoPreview, setCreatePhotoPreview] = useState<string | null>(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null);

  const filteredEmployees = useMemo(() => {
    return employees.filter((employee) => {
      const matchesSearch =
        employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (employee.employeeNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);
      const matchesDepartment = departmentFilter === "all" || employee.departmentId === departmentFilter;

      return matchesSearch && matchesDepartment;
    });
  }, [employees, searchTerm, departmentFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEmployees.length / ITEMS_PER_PAGE));
  const paginatedEmployees = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredEmployees.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [currentPage, filteredEmployees]);

  const handleSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleDepartmentFilterChange = (value: string) => {
    setDepartmentFilter(value);
    setCurrentPage(1);
  };

  const showToast = (nextToast: ToastState) => {
    setToast(nextToast);
    window.setTimeout(() => {
      setToast((currentToast) => (currentToast === nextToast ? null : currentToast));
    }, 2500);
  };

  const openCreateDialog = () => {
    setIsCreateOpen(true);
  };

  const closeCreateDialog = () => {
    if (createPhotoPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(createPhotoPreview);
    }

    setCreatePhotoPreview(null);
    setIsCreateOpen(false);
  };

  const openEditDialog = (employee: EmployeeListItem) => {
    if (editPhotoPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(editPhotoPreview);
    }

    setEditPhotoPreview(employee.photoUrl);
    setManageDialogState({
      isOpen: true,
      employee,
    });
  };

  const openViewDialog = (employee: EmployeeListItem) => {
    setViewDialogState({
      isOpen: true,
      employee,
    });
  };

  const closeViewDialog = () => {
    setViewDialogState({
      isOpen: false,
      employee: null,
    });
  };

  const closeEditDialog = () => {
    if (editPhotoPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(editPhotoPreview);
    }

    setEditPhotoPreview(null);
    setManageDialogState({
      isOpen: false,
      employee: null,
    });
  };

  const openDeleteDialog = (employeeId: string, employeeName: string) => {
    setDeleteDialogState({
      isOpen: true,
      employeeId,
      employeeName,
    });
  };

  const closeDeleteDialog = () => {
    setDeleteDialogState({
      isOpen: false,
      employeeId: "",
      employeeName: "",
    });
  };

  const handleCreateSubmit = async (formData: FormData) => {
    setIsSubmittingCreate(true);
    try {
      const result = await createEmployeeAction({ success: false }, formData);
      if (result.success) {
        closeCreateDialog();
        showToast({ type: "success", message: "Data pegawai berhasil ditambahkan." });
      } else {
        showToast({ type: "error", message: result.errorMessage ?? "Gagal menambah pegawai." });
      }
    } catch (error) {
      showToast({ type: "error", message: "Terjadi kesalahan saat menambah data." });
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  const handleUpdateSubmit = async (formData: FormData) => {
    setIsSubmittingEdit(true);
    try {
      const result = await updateEmployeeAction(formData);
      if (result.success) {
        closeEditDialog();
        showToast({ type: "success", message: "Data pegawai berhasil diperbarui." });
      } else {
        showToast({ type: "error", message: result.errorMessage ?? "Gagal memperbarui pegawai." });
      }
    } catch (error) {
      showToast({ type: "error", message: "Terjadi kesalahan saat memperbarui data." });
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleDeleteSubmit = async (formData: FormData) => {
    setIsSubmittingDelete(true);
    try {
      const result = await deleteEmployeeAction(formData);
      if (result.success) {
        closeDeleteDialog();
        showToast({ type: "success", message: "Data pegawai berhasil dihapus." });
      } else {
        showToast({ type: "error", message: result.errorMessage ?? "Gagal menghapus pegawai." });
      }
    } catch (error) {
      showToast({ type: "error", message: "Terjadi kesalahan saat menghapus data." });
    } finally {
      setIsSubmittingDelete(false);
    }
  };

  const canSubmit = departments.length > 0 && attendanceGroups.length > 0;

  const handleCreatePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0];

    if (createPhotoPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(createPhotoPreview);
    }

    if (!nextFile) {
      setCreatePhotoPreview(null);
      return;
    }

    setCreatePhotoPreview(URL.createObjectURL(nextFile));
  };

  const handleEditPhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0];

    if (editPhotoPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(editPhotoPreview);
    }

    if (!nextFile) {
      setEditPhotoPreview(manageDialogState.employee?.photoUrl ?? null);
      return;
    }

    setEditPhotoPreview(URL.createObjectURL(nextFile));
  };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Daftar Pegawai</h2>
          <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <Input
              placeholder="Cari nama atau nomor..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="h-9 w-full sm:w-64"
            />
            <select
              value={departmentFilter}
              onChange={(e) => handleDepartmentFilterChange(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:focus:ring-slate-100 sm:w-auto"
            >
              <option value="all">Semua Departemen</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            <Button className="h-9 px-4" onClick={openCreateDialog} disabled={!canSubmit}>
              Tambah
            </Button>
          </div>
        </div>

        {filteredEmployees.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            {searchTerm || departmentFilter !== "all" ? "Tidak ada pegawai yang sesuai kriteria." : "Belum ada data pegawai."}
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full border border-slate-200 text-left text-sm dark:border-slate-800">
              <thead className="bg-slate-100 text-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2">Foto</th>
                  <th className="px-3 py-2">Nomor Pegawai</th>
                  <th className="px-3 py-2">Nama</th>
                  <th className="px-3 py-2">Departemen</th>
                  <th className="px-3 py-2">Jabatan</th>
                  <th className="px-3 py-2">Tipe Pegawai</th>
                  <th className="px-3 py-2">Grup Absensi</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginatedEmployees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors align-middle">
                    <td className="px-3 py-2">
                      {employee.photoUrl ? (
                        <img src={employee.photoUrl} alt={employee.name} className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          {employee.name.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-400">{employee.employeeNumber ?? "-"}</td>
                    <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">{employee.name}</td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-400">{employee.departmentName}</td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-400">{employee.position ?? "-"}</td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-400">{employee.employeeType ?? "-"}</td>
                    <td className="px-3 py-2 text-slate-700 dark:text-slate-400">{getAttendanceGroupsSummary(employee)}</td>
                    <td className="px-3 py-2">
                      <StatusBadge isActive={employee.isActive} />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          title="Lihat"
                          onClick={() => openViewDialog(employee)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          title="Edit"
                          onClick={() => openEditDialog(employee)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-red-600"
                          title="Hapus"
                          onClick={() => openDeleteDialog(employee.id, employee.name)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 flex items-center justify-between">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menampilkan {paginatedEmployees.length} dari {employees.length} data
              </p>
              <div className="flex items-center gap-1">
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
                  onClick={() => setCurrentPage((currentValue) => Math.max(1, currentValue - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="px-3 text-sm text-slate-700 dark:text-slate-400">
                  Hal {currentPage} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  title="Halaman berikutnya"
                  className="h-8 w-8"
                  onClick={() => setCurrentPage((currentValue) => Math.min(totalPages, currentValue + 1))}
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
          </div>
        )}
      </section>

      {isCreateOpen ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg bg-white p-5 shadow-lg dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Tambah Pegawai</h3>
            <form action={handleCreateSubmit} className="mt-4 space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="create-employee-number">Nomor Pegawai</Label>
                  <Input id="create-employee-number" name="employeeNumber" placeholder="Opsional" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-name">Nama</Label>
                  <Input id="create-name" name="name" placeholder="Masukkan nama pegawai" required />
                </div>
              </div>
              <input type="hidden" name="photoUrl" value="" />
              <input type="hidden" name="existingPhotoUrl" value="" />
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="create-photo-file">Foto Pegawai</Label>
                  <Input
                    id="create-photo-file"
                    name="photoFile"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleCreatePhotoChange}
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400">Format: jpg, jpeg, png, webp. Maksimal 2 MB.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-department-id">Departemen</Label>
                  <select
                    id="create-department-id"
                    name="departmentId"
                    required
                    defaultValue=""
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="" disabled className="dark:bg-slate-950">
                      Pilih departemen aktif
                    </option>
                    {departments.map((department) => (
                      <option key={department.id} value={department.id} className="dark:bg-slate-950">
                        {department.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Preview Foto</Label>
                <EmployeePhotoPreview photoUrl={createPhotoPreview} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-attendance-group-ids">Grup Absensi (bisa pilih lebih dari satu)</Label>
                <select
                  id="create-attendance-group-ids"
                  name="attendanceGroupIds"
                  multiple
                  required
                  className="min-h-28 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                >
                  {attendanceGroups.map((attendanceGroup) => (
                    <option key={attendanceGroup.id} value={attendanceGroup.id} className="dark:bg-slate-950">
                      {attendanceGroup.name}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 rounded border-slate-300 dark:border-slate-800 dark:bg-slate-950" />
                <span>Status: Aktif</span>
              </label>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={closeCreateDialog}>
                  Batal
                </Button>
                <Button type="submit" disabled={isSubmittingCreate || !canSubmit}>
                  {isSubmittingCreate ? "Menyimpan..." : "Simpan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {manageDialogState.isOpen && manageDialogState.employee ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg bg-white p-5 shadow-lg dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Edit Pegawai</h3>
            <form action={handleUpdateSubmit} className="mt-4 space-y-4">
              <input type="hidden" name="employeeId" value={manageDialogState.employee.id} />
              <input type="hidden" name="photoUrl" value={manageDialogState.employee.photoUrl ?? ""} />
              <input type="hidden" name="existingPhotoUrl" value={manageDialogState.employee.photoUrl ?? ""} />
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="edit-employee-number">Nomor Pegawai</Label>
                  <Input id="edit-employee-number" name="employeeNumber" defaultValue={manageDialogState.employee.employeeNumber ?? ""} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Nama</Label>
                  <Input id="edit-name" name="name" defaultValue={manageDialogState.employee.name} required />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="edit-photo-file">Foto Pegawai</Label>
                  <Input
                    id="edit-photo-file"
                    name="photoFile"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleEditPhotoChange}
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400">Format: jpg, jpeg, png, webp. Maksimal 2 MB.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-department-id">Departemen</Label>
                  <select
                    id="edit-department-id"
                    name="departmentId"
                    required
                    defaultValue={manageDialogState.employee.departmentId}
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {departments.map((department) => (
                      <option key={department.id} value={department.id} className="dark:bg-slate-950">
                        {department.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Preview Foto</Label>
                <EmployeePhotoPreview photoUrl={editPhotoPreview} name={manageDialogState.employee.name} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-attendance-group-ids">Grup Absensi (bisa pilih lebih dari satu)</Label>
                <select
                  id="edit-attendance-group-ids"
                  name="attendanceGroupIds"
                  multiple
                  required
                  defaultValue={manageDialogState.employee.activeAttendanceGroups.map((group) => group.id)}
                  className="min-h-28 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                >
                  {attendanceGroups.map((attendanceGroup) => (
                    <option key={attendanceGroup.id} value={attendanceGroup.id} className="dark:bg-slate-950">
                      {attendanceGroup.name}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={manageDialogState.employee.isActive}
                  className="h-4 w-4 rounded border-slate-300 dark:border-slate-800 dark:bg-slate-950"
                />
                <span>Status: Aktif</span>
              </label>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={closeEditDialog}>
                  Batal
                </Button>
                <Button type="submit" disabled={isSubmittingEdit}>
                  {isSubmittingEdit ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {viewDialogState.isOpen && viewDialogState.employee ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 px-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-lg bg-white p-5 shadow-lg dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Detail Pegawai</h3>
            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-4">
                <EmployeePhotoPreview photoUrl={viewDialogState.employee.photoUrl} name={viewDialogState.employee.name} />
                <div>
                  <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{viewDialogState.employee.name}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{viewDialogState.employee.employeeNumber ?? "Tanpa nomor pegawai"}</p>
                </div>
              </div>
              <dl className="grid gap-4 text-sm md:grid-cols-2">
                <div className="space-y-1">
                  <dt className="text-slate-500 dark:text-slate-400">Departemen</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">{viewDialogState.employee.departmentName}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-slate-500 dark:text-slate-400">Jabatan</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">{viewDialogState.employee.position ?? "-"}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-slate-500 dark:text-slate-400">Tipe Pegawai</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">{viewDialogState.employee.employeeType ?? "-"}</dd>
                </div>
                <div className="space-y-1">
                  <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                  <dd>
                    <StatusBadge isActive={viewDialogState.employee.isActive} />
                  </dd>
                </div>
                <div className="md:col-span-2 space-y-1">
                  <dt className="text-slate-500 dark:text-slate-400">Grup Absensi</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">{getAttendanceGroupsSummary(viewDialogState.employee)}</dd>
                </div>
              </dl>
            </div>
            <div className="mt-6 flex justify-end">
              <Button type="button" variant="outline" onClick={closeViewDialog}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteDialogState.isOpen ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-lg dark:bg-slate-900 dark:border dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Konfirmasi Hapus</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Yakin ingin menghapus pegawai <strong>{deleteDialogState.employeeName}</strong>?
            </p>

            <form action={handleDeleteSubmit} className="mt-5">
              <input type="hidden" name="employeeId" value={deleteDialogState.employeeId} />

              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="outline" className="w-full" onClick={closeDeleteDialog} disabled={isSubmittingDelete}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  className="w-full"
                  disabled={isSubmittingDelete}
                >
                  {isSubmittingDelete ? "Menghapus..." : "Ya, Hapus"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div
          className={`fixed right-4 top-4 z-[60] rounded-md px-4 py-2 text-sm font-medium shadow-lg ${
            toast.type === "success" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Pencil,
  Trash2,
  Plus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserRole } from "@prisma/client";
import {
  createUserAction,
  deleteUserAction,
  updateUserAction,
  type UserActionState,
} from "./actions";

type UserListItem = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  photoUrl: string | null;
  isActive: boolean;
};

const initialActionState: UserActionState = { success: false };
const PAGE_SIZE = 10;

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-800 dark:bg-slate-900">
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

function RoleBadge({ role }: { role: UserRole }) {
  const styles = {
    [UserRole.SUPER_ADMIN]: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    [UserRole.ADMIN]: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    [UserRole.LEADER]: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[role]}`}>
      {role}
    </span>
  );
}

function PhotoPicker({ id, name, defaultValue }: { id: string; name: string; defaultValue?: string | null }) {
  const [preview, setPreview] = useState<string | null>(defaultValue || null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Foto</Label>
      <div className="flex items-center gap-4">
        <div className="h-16 w-16 overflow-hidden rounded-full border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
          {preview ? (
            <img src={preview} alt="Preview" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate-400 dark:text-slate-500">No Photo</div>
          )}
        </div>
        <div className="flex-1">
          <Input id={id} type="file" accept="image/*" onChange={handleFileChange} />
          <input type="hidden" name={name} value={preview || ""} />
        </div>
      </div>
    </div>
  );
}

function Toast({ message, type = "success" }: { message: string; type?: "success" | "error" }) {
  const bgColor = type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400" : "bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400";
  return (
    <div className={`fixed right-4 top-4 z-[60] rounded-md border px-4 py-2 text-sm shadow-lg ${bgColor}`}>
      {message}
    </div>
  );
}

export default function UserManagement({ users: initialUsers }: { users: UserListItem[] }) {
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserListItem | null>(null);

  const [createState, createAction, isCreating] = useActionState(createUserAction, initialActionState);
  const [updateState, updateAction, isUpdating] = useActionState(
    (state: UserActionState, formData: FormData) => updateUserAction(selectedUser?.id || "", state, formData),
    initialActionState
  );
  const [deleteState, deleteAction, isDeleting] = useActionState(
    (state: UserActionState) => deleteUserAction(selectedUser?.id || "", state),
    initialActionState
  );

  useEffect(() => {
    if (createState.success && createState.message) {
      setToast({ message: createState.message, type: "success" });
      setIsCreateModalOpen(false);
      router.refresh();
    } else if (createState.error) {
      setToast({ message: createState.error, type: "error" });
    }
  }, [createState, router]);

  useEffect(() => {
    if (updateState.success && updateState.message) {
      setToast({ message: updateState.message, type: "success" });
      setIsEditModalOpen(false);
      router.refresh();
    } else if (updateState.error) {
      setToast({ message: updateState.error, type: "error" });
    }
  }, [updateState, router]);

  useEffect(() => {
    if (deleteState.success && deleteState.message) {
      setToast({ message: deleteState.message, type: "success" });
      setIsDeleteModalOpen(false);
      router.refresh();
    } else if (deleteState.error) {
      setToast({ message: deleteState.error, type: "error" });
    }
  }, [deleteState, router]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const filteredUsers = useMemo(() => {
    return initialUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email.toLowerCase().includes(search.toLowerCase())
    );
  }, [initialUsers, search]);

  const totalPages = Math.ceil(filteredUsers.length / PAGE_SIZE);
  const paginatedUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast.message} type={toast.type} />}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Input
            placeholder="Cari nama atau email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Button onClick={() => setIsCreateModalOpen(true)} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" /> Tambah User
        </Button>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 dark:bg-slate-800/50 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium text-center">Role</th>
                <th className="px-4 py-3 font-medium text-center">Status</th>
                <th className="px-4 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedUsers.length > 0 ? (
                paginatedUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
                          {user.photoUrl ? (
                            <img src={user.photoUrl} alt={user.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs font-bold text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-medium text-slate-900 dark:text-slate-100">{user.name}</div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <RoleBadge role={user.role} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge isActive={user.isActive} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-blue-600"
                          onClick={() => {
                            setSelectedUser(user);
                            setIsEditModalOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-red-600"
                          onClick={() => {
                            setSelectedUser(user);
                            setIsDeleteModalOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    Tidak ada data user.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/30">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan {(page - 1) * PAGE_SIZE + 1} sampai{" "}
              {Math.min(page * PAGE_SIZE, filteredUsers.length)} dari {filteredUsers.length} entri
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={page === 1}
                onClick={() => setPage(1)}
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-3 text-xs font-medium text-slate-600 dark:text-slate-400">
                Hal {page} dari {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={page === totalPages}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                disabled={page === totalPages}
                onClick={() => setPage(totalPages)}
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {isCreateModalOpen && (
        <Modal onClose={() => setIsCreateModalOpen(false)}>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Tambah User Baru</h3>
          </div>
          <form action={createAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="create-name">Nama Lengkap</Label>
              <Input id="create-name" name="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-email">Email</Label>
              <Input id="create-email" name="email" type="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-password">Password</Label>
              <Input id="create-password" name="password" type="password" required />
            </div>
            <PhotoPicker id="create-photo" name="photoUrl" />
            <div className="space-y-2">
              <Label htmlFor="create-role">Role</Label>
              <select
                id="create-role"
                name="role"
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:ring-offset-slate-950 dark:focus-visible:ring-slate-300"
                required
              >
                <option value={UserRole.ADMIN}>ADMIN</option>
                <option value={UserRole.LEADER}>LEADER</option>
                <option value={UserRole.SUPER_ADMIN}>SUPER_ADMIN</option>
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <input type="checkbox" id="create-isActive" name="isActive" defaultChecked className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950" />
              <Label htmlFor="create-isActive">User Aktif</Label>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={() => setIsCreateModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {isEditModalOpen && selectedUser && (
        <Modal onClose={() => setIsEditModalOpen(false)}>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Edit User</h3>
          </div>
          <form action={updateAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nama Lengkap</Label>
              <Input id="edit-name" name="name" defaultValue={selectedUser.name} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-email">Email</Label>
              <Input id="edit-email" name="email" type="email" defaultValue={selectedUser.email} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-password">Password (kosongkan jika tidak diubah)</Label>
              <Input id="edit-password" name="password" type="password" />
            </div>
            <PhotoPicker id="edit-photo" name="photoUrl" defaultValue={selectedUser.photoUrl} />
            <div className="space-y-2">
              <Label htmlFor="edit-role">Role</Label>
              <select
                id="edit-role"
                name="role"
                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:ring-offset-slate-950 dark:focus-visible:ring-slate-300"
                defaultValue={selectedUser.role}
                required
              >
                <option value={UserRole.ADMIN}>ADMIN</option>
                <option value={UserRole.LEADER}>LEADER</option>
                <option value={UserRole.SUPER_ADMIN}>SUPER_ADMIN</option>
              </select>
            </div>
            <div className="flex items-center space-x-2">
              <input type="checkbox" id="edit-isActive" name="isActive" defaultChecked={selectedUser.isActive} className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950" />
              <Label htmlFor="edit-isActive">User Aktif</Label>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={() => setIsEditModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isUpdating}>
                {isUpdating ? "Memperbarui..." : "Perbarui"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {isDeleteModalOpen && selectedUser && (
        <Modal onClose={() => setIsDeleteModalOpen(false)}>
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Hapus User</h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Apakah Anda yakin ingin menghapus user <strong>{selectedUser.name}</strong>? Tindakan ini tidak dapat dibatalkan.
            </p>
          </div>
          <form action={deleteAction} className="flex justify-end gap-3">
            <Button variant="outline" type="button" onClick={() => setIsDeleteModalOpen(false)}>
              Batal
            </Button>
            <Button variant="destructive" type="submit" disabled={isDeleting}>
              {isDeleting ? "Menghapus..." : "Hapus User"}
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
}

"use client";

import { useActionState, useEffect, useState } from "react";
import { UserRole } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateUserAction, UserActionState } from "../users/actions";

type UserProfile = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  photoUrl: string | null;
  isActive: boolean;
};

export function ProfileClient({ user }: { user: UserProfile }) {
  const [preview, setPreview] = useState<string | null>(user.photoUrl);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const [updateState, updateAction, isUpdating] = useActionState(
    (state: UserActionState, formData: FormData) => updateUserAction(user.id, state, formData),
    { success: false }
  );

  useEffect(() => {
    if (updateState.success) {
      setMessage({ text: updateState.message || "Profil berhasil diperbarui", type: "success" });
    } else if (updateState.error) {
      setMessage({ text: updateState.error, type: "error" });
    }
  }, [updateState]);

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [message]);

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
    <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      {message && (
        <div className={`mb-6 rounded-md border p-3 text-sm ${message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400" : "border-red-200 bg-red-50 text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400"}`}>
          {message.text}
        </div>
      )}

      <form action={updateAction} className="space-y-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="h-24 w-24 overflow-hidden rounded-full border-2 border-slate-200 bg-slate-50 shadow-inner dark:border-slate-800 dark:bg-slate-950">
            {preview ? (
              <img src={preview} alt="Avatar" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-slate-100 text-2xl font-bold text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="flex-1 space-y-2">
            <Label htmlFor="profile-photo">Foto Profil</Label>
            <Input id="profile-photo" type="file" accept="image/*" onChange={handleFileChange} />
            <p className="text-xs text-slate-500 dark:text-slate-400">Gunakan file gambar (JPG, PNG) maksimal 2MB.</p>
            <input type="hidden" name="photoUrl" value={preview || ""} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="profile-name">Nama Lengkap</Label>
            <Input id="profile-name" name="name" defaultValue={user.name} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-email">Email</Label>
            <Input id="profile-email" name="email" type="email" defaultValue={user.email} required />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="profile-role">Role</Label>
          <Input id="profile-role" value={user.role} disabled className="bg-slate-50 dark:bg-slate-950 dark:text-slate-400" />
          <input type="hidden" name="role" value={user.role} />
          <input type="hidden" name="isActive" value={user.isActive ? "on" : "off"} />
        </div>

        <div className="border-t border-slate-100 pt-6 dark:border-slate-800">
          <h4 className="mb-4 text-sm font-semibold text-slate-900 dark:text-slate-100">Ubah Password</h4>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="profile-password">Password Baru</Label>
              <Input id="profile-password" name="password" type="password" placeholder="Kosongkan jika tidak diubah" />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={isUpdating}>
            {isUpdating ? "Menyimpan..." : "Simpan Perubahan"}
          </Button>
        </div>
      </form>
    </div>
  );
}

import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth-session";
import { getUserById } from "@/services/user-service";
import { ProfileClient } from "./profile-client";

export default async function ProfilePage() {
  const session = await getAdminSession();
  
  if (!session) {
    redirect("/login");
  }

  const user = await getUserById(session.userId);

  if (!user) {
    redirect("/login");
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Profil Saya</h1>
        <p className="mt-1 text-sm text-slate-500">Kelola informasi profil dan keamanan akun Anda.</p>
      </header>

      <div className="max-w-2xl">
        <ProfileClient user={user} />
      </div>
    </section>
  );
}

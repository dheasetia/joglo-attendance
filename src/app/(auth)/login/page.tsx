import { redirect } from "next/navigation";
import Image from "next/image";

import { isLoggedInAdmin } from "@/lib/auth-session";

import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const isLoggedIn = await isLoggedInAdmin();

  if (isLoggedIn) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <section className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col items-center">
          <Image src="/logo_joglo_small.png" alt="Logo Joglo Qur'an" width={80} height={80} className="mb-4 rounded-full" priority loading="eager" />
          <h1 className="text-xl font-semibold text-slate-900 text-center">Login Admin</h1>
          <p className="mt-2 text-sm text-slate-600 text-center">Masuk untuk mengelola operasional absensi RFID.</p>
        </div>

        <LoginForm />
      </section>
    </main>
  );
}

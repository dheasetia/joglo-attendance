import { redirect } from "next/navigation";

import { getAdminSession } from "@/lib/auth-session";

export default async function HomePage() {
  const adminSession = await getAdminSession();

  if (!adminSession) {
    redirect("/login");
  }

  // Use absolute URL redirect for robustness
  redirect("/dashboard");
}
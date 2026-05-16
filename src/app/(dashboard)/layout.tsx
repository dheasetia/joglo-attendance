import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth-session";
import { getUserById } from "@/services/user-service";
import { DashboardClientWrapper } from "@/components/layout/dashboard-client-wrapper";

type DashboardLayoutProps = {
  children: React.ReactNode;
};

export default async function DashboardLayout({ children }: DashboardLayoutProps) {
  let adminSession;
  try {
    adminSession = await getAdminSession();
  } catch (error: any) {
    if (error?.digest === 'DYNAMIC_SERVER_USAGE') {
      throw error;
    }
    console.error("Failed to get admin session:", error);
    redirect("/login");
  }

  if (!adminSession) {
    redirect("/login");
  }

  const userData = {
    id: adminSession.userId,
    name: adminSession.name || "Admin",
    email: "", // Will be fetched if needed, or we can use generic
    role: adminSession.role,
    photoUrl: adminSession.photoUrl,
  };

  // We still need email for the topbar, let's fetch full user if name/email is missing
  // But wait, the topbar needs email too.
  
  let user = adminSession;
  if (!user.name) {
    const dbUser = await getUserById(adminSession.userId);
    if (dbUser) {
      user = {
        ...adminSession,
        name: dbUser.name,
        photoUrl: dbUser.photoUrl,
        email: dbUser.email
      } as any;
    }
  }

  const finalUserData = {
    id: user.userId,
    name: user.name || "Admin",
    email: (user as any).email || "",
    role: user.role,
    photoUrl: user.photoUrl || null,
  };

  return (
    <DashboardClientWrapper user={finalUserData}>
      {children}
    </DashboardClientWrapper>
  );
}

"use client";

import { useState } from "react";
import { DashboardContentArea } from "@/components/layout/dashboard-content-area";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { DashboardTopbar, UserData } from "@/components/layout/dashboard-topbar";

interface DashboardClientWrapperProps {
  children: React.ReactNode;
  user: UserData;
}

export function DashboardClientWrapper({ children, user }: DashboardClientWrapperProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 md:flex">
      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-[80] bg-black/50 md:hidden" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <DashboardSidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />

      <div className="flex min-h-screen flex-1 flex-col overflow-hidden">
        <DashboardTopbar 
          user={user} 
          onMenuClick={() => setIsSidebarOpen(true)} 
        />
        <DashboardContentArea className="bg-slate-100 dark:bg-slate-950">
          {children}
        </DashboardContentArea>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

type SidebarMenuItem = {
  label: string;
  href?: string;
};

const sidebarMenu: SidebarMenuItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Departemen", href: "/master/departemen" },
  { label: "Pegawai", href: "/master/pegawai" },
  { label: "Grup Absensi", href: "/master/grup-absensi" },
  { label: "Kartu RFID", href: "/master/kartu-rfid" },
  { label: "Absensi Hari Ini", href: "/absensi/hari-ini" },
  { label: "Attendance Log", href: "/absensi/logs" },
  { label: "Izin/Sakit/Cuti", href: "/absensi/izin-sakit-cuti" },
  { label: "Rekap Bulanan", href: "/absensi/rekap-bulanan" },
  { label: "Kiosk RFID", href: "/kiosk/rfid-attendance" },
  { label: "User Management", href: "/settings/users" },
];

interface DashboardSidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export function DashboardSidebar({ isOpen, setIsOpen }: DashboardSidebarProps) {
  const pathname = usePathname();

  return (
    <aside 
      className={`fixed inset-y-0 left-0 z-[90] w-72 transform border-r border-slate-200 bg-white transition-transform duration-300 ease-in-out dark:border-slate-800 dark:bg-slate-900 md:relative md:translate-x-0 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-5 dark:border-slate-800 sm:px-6">
        <div className="flex items-center gap-3">
          <Image src="/logo_joglo_small.png" alt="Logo Joglo Qur'an" width={40} height={40} className="rounded-full" unoptimized priority loading="eager" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 leading-tight">Panel Admin</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Absensi Joglo Qur&apos;an</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setIsOpen(false)}
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      <nav className="h-[calc(100vh-81px)] overflow-y-auto p-3 sm:p-4">
        <ul className="space-y-1.5">
          {sidebarMenu.map((item) => (
            <li key={item.label}>
              {item.href ? (
                <Link
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`block rounded-md px-3 py-2.5 text-sm font-medium transition ${
                    pathname === item.href
                      ? "bg-slate-900 text-white shadow-sm dark:bg-slate-100 dark:text-slate-900"
                      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              ) : (
                <span className="flex cursor-not-allowed items-center justify-between rounded-md px-3 py-2 text-sm text-slate-400 dark:text-slate-500">
                  <span>{item.label}</span>
                  <span className="text-xs">Segera</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

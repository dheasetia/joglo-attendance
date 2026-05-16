import { NextResponse } from "next/server";
import * as XLSX from "xlsx";

import { KIOSK_ALLOWED_ROLES, getAdminSession, hasAllowedRole } from "@/lib/auth-session";
import { getMonthlyAttendanceReport } from "@/services/monthly-attendance-report-service";

function getCurrentMonth(): number {
  return new Date().getMonth() + 1;
}

function getCurrentYear(): number {
  return new Date().getFullYear();
}

function parseMonth(value: string | null): number {
  if (!value) {
    return getCurrentMonth();
  }

  const parsedValue = Number(value);

  if (Number.isNaN(parsedValue) || parsedValue < 1 || parsedValue > 12) {
    return getCurrentMonth();
  }

  return parsedValue;
}

function parseYear(value: string | null): number {
  if (!value) {
    return getCurrentYear();
  }

  const parsedValue = Number(value);

  if (Number.isNaN(parsedValue) || parsedValue < 2000 || parsedValue > 3000) {
    return getCurrentYear();
  }

  return parsedValue;
}

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<NextResponse> {
  const session = await getAdminSession();

  if (!session) {
    return NextResponse.json(
      {
        success: false,
        message: "Unauthorized: silakan login sebagai admin terlebih dahulu.",
      },
      { status: 401 },
    );
  }

  const isAllowedRole = hasAllowedRole(session.role, KIOSK_ALLOWED_ROLES);

  if (!isAllowedRole) {
    return NextResponse.json(
      {
        success: false,
        message: "Forbidden: hanya SUPER_ADMIN atau ADMIN yang dapat mengakses export rekap bulanan.",
      },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  const selectedMonth = parseMonth(url.searchParams.get("month"));
  const selectedYear = parseYear(url.searchParams.get("year"));
  const departmentId = url.searchParams.get("departmentId")?.trim() || undefined;
  const attendanceGroupId = url.searchParams.get("attendanceGroupId")?.trim() || undefined;

  const reportItems = await getMonthlyAttendanceReport({
    month: selectedMonth,
    year: selectedYear,
    departmentId,
    attendanceGroupId,
  });

  const rows = reportItems.map((item, index) => ({
    No: index + 1,
    "Nama Pegawai": item.employeeName,
    Departemen: item.departmentName,
    "Grup Absensi": item.attendanceGroupName,
    "Total Sesi Wajib": item.totalRequiredSessions,
    Hadir: item.present,
    Terlambat: item.late,
    "Total Menit Terlambat": item.totalLateMinutes,
    Izin: item.izin,
    Sakit: item.sakit,
    Cuti: item.cuti,
    Alfa: item.alfa,
  }));

  const workbook = XLSX.utils.book_new();
  const worksheet = XLSX.utils.json_to_sheet(rows, {
    header: [
      "No",
      "Nama Pegawai",
      "Departemen",
      "Grup Absensi",
      "Total Sesi Wajib",
      "Hadir",
      "Terlambat",
      "Total Menit Terlambat",
      "Izin",
      "Sakit",
      "Cuti",
      "Alfa",
    ],
  });

  XLSX.utils.book_append_sheet(workbook, worksheet, "Rekap Bulanan");

  const fileBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
  const monthLabel = String(selectedMonth).padStart(2, "0");
  const fileName = `rekap-bulanan-${selectedYear}-${monthLabel}.xlsx`;

  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
"use client";

import { AttendanceLogResultType } from "@prisma/client";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

import type { ProcessRfidScanResult } from "@/services/attendance-service";

type KioskTodayLogItem = {
  id: string;
  scannedAt: string;
  uid: string;
  employeeName: string | null;
  result: AttendanceLogResultType;
  message: string | null;
};

type KioskRfidAttendanceClientProps = {
  initialLogs: KioskTodayLogItem[];
};

type ScanFeedbackTone = "success" | "danger" | "warning" | "neutral";

const resultLabelMap: Record<AttendanceLogResultType, string> = {
  CHECKIN_ACCEPTED: "Check-in diterima",
  CHECKOUT_ACCEPTED: "Check-out diterima",
  UNKNOWN_CARD: "Kartu tidak dikenal",
  INACTIVE_CARD: "Kartu nonaktif",
  INACTIVE_EMPLOYEE: "Pegawai nonaktif",
  OUTSIDE_WINDOW: "Di luar jadwal absensi",
  DUPLICATE_SCAN: "Scan duplikat",
  ERROR: "Error",
};

function formatDateTime(value: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(value);
}

function formatLogTime(value: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function formatScanTime(value?: string): string {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function getInitials(name?: string): string {
  if (!name?.trim()) {
    return "?";
  }

  const words = name.trim().split(/\s+/).slice(0, 2);
  return words.map((word) => word[0]?.toUpperCase() ?? "").join("") || "?";
}

function getLateMinutesFromMessage(message: string): number | null {
  const matchedMinutes = message.match(/(\d+)\s*menit/i);
  if (!matchedMinutes?.[1]) {
    return null;
  }

  return Number(matchedMinutes[1]);
}

function getFeedbackTone(scanResult: ProcessRfidScanResult | null): ScanFeedbackTone {
  if (!scanResult) {
    return "neutral";
  }

  if (scanResult.result === AttendanceLogResultType.UNKNOWN_CARD) {
    return "danger";
  }

  if (scanResult.attendanceStatus === "LATE") {
    return "warning";
  }

  if (scanResult.success) {
    return "success";
  }

  return "danger";
}

function getFeedbackTitle(scanResult: ProcessRfidScanResult | null): string {
  if (!scanResult) {
    return "Siap menerima scan RFID";
  }

  if (scanResult.result === AttendanceLogResultType.UNKNOWN_CARD) {
    return "Kartu tidak dikenal";
  }

  if (scanResult.attendanceStatus === "LATE") {
    const lateMinutes = getLateMinutesFromMessage(scanResult.message);
    if (lateMinutes !== null) {
      return `Terlambat ${lateMinutes} menit`;
    }

    return "Terlambat";
  }

  if (scanResult.success) {
    return "Berhasil hadir";
  }

  return "Scan gagal";
}

function getFeedbackStyle(tone: ScanFeedbackTone): string {
  if (tone === "success") {
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }

  if (tone === "warning") {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }

  if (tone === "danger") {
    return "border-rose-200 bg-rose-50 text-rose-800";
  }

  return "border-slate-200 bg-white text-slate-700";
}

function getResultLabel(result?: string): string {
  if (!result) {
    return "-";
  }

  return resultLabelMap[result as AttendanceLogResultType] ?? result.replaceAll("_", " ");
}

function getAttendanceStatusLabel(value?: string): string {
  if (!value) {
    return "-";
  }

  if (value === "PRESENT") {
    return "Hadir";
  }

  if (value === "LATE") {
    return "Terlambat";
  }

  return value;
}

export function KioskRfidAttendanceClient({ initialLogs }: KioskRfidAttendanceClientProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [currentDateTime, setCurrentDateTime] = useState<Date>(new Date());
  const [uidValue, setUidValue] = useState<string>("");
  const [lastScanResult, setLastScanResult] = useState<ProcessRfidScanResult | null>(null);
  const [lastScannedUid, setLastScannedUid] = useState<string>("");
  const [recentLogs, setRecentLogs] = useState<KioskTodayLogItem[]>(initialLogs);
  const [submitError, setSubmitError] = useState<string>("");

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);

    return () => window.clearInterval(timerId);
  }, []);

  const feedbackTone = useMemo(() => getFeedbackTone(lastScanResult), [lastScanResult]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedUid = uidValue.trim();

    if (!trimmedUid) {
      setSubmitError("UID wajib diisi.");
      inputRef.current?.focus();
      return;
    }

    setSubmitError("");
    setLastScannedUid(trimmedUid);

    try {
      const response = await fetch("/api/attendance/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ uid: trimmedUid }),
      });

      const responseJson = (await response.json()) as ProcessRfidScanResult | { message?: string };

      if (!response.ok) {
        setLastScanResult(null);
        setSubmitError(responseJson.message ?? "Terjadi kesalahan saat memproses scan.");
      } else {
        const scanResult = responseJson as ProcessRfidScanResult;
        setLastScanResult(scanResult);
        setRecentLogs((previousLogs) => {
          const nextLog: KioskTodayLogItem = {
            id: `${scanResult.scannedAt}-${trimmedUid}`,
            scannedAt: scanResult.scannedAt,
            uid: trimmedUid,
            employeeName: scanResult.employeeName ?? null,
            result: (scanResult.result as AttendanceLogResultType) ?? AttendanceLogResultType.ERROR,
            message: scanResult.message ?? null,
          };

          return [nextLog, ...previousLogs].slice(0, 10);
        });
      }
    } catch {
      setLastScanResult(null);
      setSubmitError("Terjadi kesalahan koneksi. Silakan coba lagi.");
    } finally {
      setUidValue("");
      inputRef.current?.focus();
    }
  }

  return (
    <section className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center gap-4 text-center">
          <Image src="/logo_joglo_small.png" alt="Logo Joglo Qur'an" width={80} height={80} className="rounded-full" priority loading="eager" />
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-slate-500">Kiosk RFID</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Absensi Pegawai Joglo Qur&apos;an</h1>
            <p className="mt-4 text-2xl font-semibold text-slate-700">{formatDateTime(currentDateTime)}</p>
          </div>
        </div>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label htmlFor="rfid-uid" className="block text-lg font-semibold text-slate-900">
            Input UID RFID
          </label>
          <input
            ref={inputRef}
            id="rfid-uid"
            name="uid"
            type="text"
            autoComplete="off"
            value={uidValue}
            onChange={(event) => setUidValue(event.target.value)}
            className="h-16 w-full rounded-lg border border-slate-300 px-4 text-2xl font-semibold tracking-wide text-slate-900 outline-none ring-offset-white focus-visible:ring-2 focus-visible:ring-slate-400"
            placeholder="Tempelkan kartu RFID..."
            aria-label="Input UID RFID"
          />
          {submitError ? <p className="text-base font-medium text-rose-600">{submitError}</p> : null}
        </form>
      </section>

      <section className={`rounded-xl border p-6 shadow-sm ${getFeedbackStyle(feedbackTone)}`}>
        <p className="text-sm font-semibold uppercase tracking-wide">Hasil Scan Terakhir</p>
        <p className="mt-2 text-4xl font-extrabold sm:text-5xl">{getFeedbackTitle(lastScanResult)}</p>
        <p className="mt-3 text-lg font-medium">{lastScanResult?.message ?? "Menunggu scan kartu RFID."}</p>

        {lastScanResult?.result === AttendanceLogResultType.UNKNOWN_CARD ? (
          <p className="mt-2 text-base font-semibold">UID Discan: {lastScannedUid}</p>
        ) : null}

        {lastScanResult ? (
          <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <div className="rounded-lg border border-current/20 bg-white/60 p-4">
              <p className="text-sm font-semibold uppercase tracking-wide">Data Pegawai</p>
              <div className="mt-3 flex items-center gap-4">
                {lastScanResult.employeePhotoUrl ? (
                  <img
                    src={lastScanResult.employeePhotoUrl}
                    alt={lastScanResult.employeeName ? `Foto ${lastScanResult.employeeName}` : "Foto pegawai"}
                    className="h-20 w-20 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-slate-300 bg-slate-100 text-2xl font-bold text-slate-700">
                    {getInitials(lastScanResult.employeeName)}
                  </div>
                )}
                <div className="space-y-1">
                  <p className="text-2xl font-bold leading-tight">{lastScanResult.employeeName ?? "Pegawai tidak ditemukan"}</p>
                  <p className="text-base font-medium">Departemen: {lastScanResult.departmentName ?? "-"}</p>
                  <p className="text-base font-medium">Sesi: {lastScanResult.attendanceGroupName ?? "-"}</p>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-current/20 bg-white/60 p-4">
              <p className="text-sm font-semibold uppercase tracking-wide">Detail Scan</p>
              <dl className="mt-3 space-y-2 text-base">
                <div className="flex items-center justify-between gap-3">
                  <dt className="font-semibold">Jam Scan</dt>
                  <dd>{formatScanTime(lastScanResult.scannedAt)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="font-semibold">Check Type</dt>
                  <dd>{lastScanResult.checkType ?? "-"}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="font-semibold">Status</dt>
                  <dd>{getAttendanceStatusLabel(lastScanResult.attendanceStatus)}</dd>
                </div>
                {typeof lastScanResult.lateMinutes === "number" ? (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="font-semibold">Late Minutes</dt>
                    <dd>{lastScanResult.lateMinutes} menit</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </div>
        ) : null}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-900">10 Log Scan Terakhir Hari Ini</h2>
        </div>

        {recentLogs.length === 0 ? (
          <p className="mt-4 text-base text-slate-500">Belum ada scan hari ini.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-base">
              <thead className="border-b border-slate-200 text-sm uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Waktu</th>
                  <th className="px-3 py-2">UID</th>
                  <th className="px-3 py-2">Pegawai</th>
                  <th className="px-3 py-2">Result</th>
                  <th className="px-3 py-2">Pesan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-3 py-3 font-semibold">{formatLogTime(log.scannedAt)}</td>
                    <td className="whitespace-nowrap px-3 py-3 font-medium">{log.uid}</td>
                    <td className="whitespace-nowrap px-3 py-3">{log.employeeName ?? "-"}</td>
                    <td className="whitespace-nowrap px-3 py-3">{getResultLabel(log.result)}</td>
                    <td className="px-3 py-3">{log.message?.trim() ? log.message : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}

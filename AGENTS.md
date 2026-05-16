# AGENTS.md

## Tujuan Dokumen
Panduan kerja agen/pengembang untuk menjaga fokus MVP aplikasi Absensi Pegawai Joglo Qur’an berbasis RFID.

## Konteks Project
- Aplikasi absensi untuk pegawai dan pengajar Pondok Pesantren Joglo Qur’an.
- Mekanisme utama absensi menggunakan scan kartu RFID di komputer kantor.
- RFID reader berperan seperti keyboard yang mengirim UID ke `input`.

## Stack Utama
- Next.js App Router
- TypeScript
- Prisma
- PostgreSQL
- Tailwind CSS
- shadcn/ui
- Zod

## Aturan Bahasa
- Penjelasan produk dan label UI menggunakan Bahasa Indonesia.
- Nama teknis seperti `model`, `table`, `field`, `function`, `variable`, `service` menggunakan English.

## Aturan Produk Kritis
- Hanya admin yang melakukan login (`SUPER_ADMIN`, `ADMIN`, `LEADER`).
- Pegawai tidak memiliki alur login.
- Admin membuka halaman kiosk RFID untuk operasional absensi.
- Pegawai cukup scan kartu RFID.
- Setiap scan RFID wajib tercatat di `attendance_logs` (termasuk scan gagal/unknown).

## Batasan MVP
- Bangun fitur sesuai dokumen scope MVP saja.
- Jangan mengerjakan: mobile app, GPS, face recognition, payroll, WhatsApp notification, login pegawai, approval izin online.

## Aturan Pengembangan
- Perubahan harus kecil, terfokus, dan tidak menyentuh file yang tidak relevan.
- Gunakan Zod untuk validasi input/form.
- Gunakan Prisma untuk akses data.
- Tempatkan business logic di `services`, bukan di React components.
- Prioritaskan solusi sederhana yang siap jalan untuk MVP.
- Setelah implementasi, selalu jelaskan file yang berubah dan langkah manual testing.
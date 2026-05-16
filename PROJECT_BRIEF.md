# PROJECT_BRIEF

## Ringkasan
Aplikasi ini adalah sistem Absensi Pegawai Joglo Qur’an berbasis RFID untuk kebutuhan operasional harian pegawai dan pengajar.

## Tujuan MVP
- Menyediakan alur absensi yang cepat: admin membuka kiosk, pegawai scan kartu.
- Mencatat kehadiran harian secara konsisten (check-in/check-out).
- Menyediakan data rekap harian dan bulanan untuk monitoring.
- Menyimpan jejak audit melalui log setiap scan RFID.

## Aktor Sistem
- `SUPER_ADMIN`: kelola penuh master data dan akses sistem.
- `ADMIN`: operasional harian (master data, kiosk, absensi, izin/sakit/cuti, rekap).
- `LEADER`: akses monitoring sesuai kewenangan yang ditetapkan.
- `EMPLOYEE` (tanpa login): hanya melakukan scan kartu RFID.

## Alur Utama Produk
1. Admin login ke sistem.
2. Admin membuka halaman kiosk absensi RFID di komputer kantor.
3. Pegawai scan kartu RFID ke reader.
4. UID masuk otomatis ke `uidInput` karena reader bertindak sebagai keyboard.
5. Sistem memproses scan berdasarkan `attendanceGroup` pegawai.
6. Sistem menentukan status `checkIn` atau `checkOut`.
7. Setiap scan disimpan ke `attendance_logs`, termasuk scan gagal/unknown.

## Batasan Tahap Ini
- Dokumen ini menjadi fondasi awal pengembangan.
- Belum mencakup implementasi kode aplikasi, schema database, maupun desain UI final.
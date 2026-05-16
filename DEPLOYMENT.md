# Panduan Deployment ke Render.com

Dokumen ini menjelaskan langkah-langkah untuk melakukan deployment aplikasi **Joglo Attendance** ke Render.com.

## Prasyarat
1. Akun [Render.com](https://render.com).
2. Repositori GitHub berisi kode aplikasi ini.

## Langkah-langkah Deployment

### 1. Menggunakan Blueprint (Rekomendasi)
Render akan otomatis mendeteksi file `render.yaml` di root direktori.
1. Masuk ke dashboard Render.
2. Klik **New +** lalu pilih **Blueprint**.
3. Hubungkan dengan repositori GitHub Anda.
4. Render akan membuat 2 layanan secara otomatis:
   - **Layanan Web**: `joglo-attendance` (Next.js)
   - **Database**: `joglo-attendance-db` (PostgreSQL)
5. Tunggu proses build selesai.

### 2. Variabel Lingkungan (Environment Variables)
Jika Anda melakukan setup secara manual (tanpa Blueprint), pastikan variabel berikut dikonfigurasi di Layanan Web:

| Key | Value | Keterangan |
|---|---|---|
| `DATABASE_URL` | `postgresql://...` | Didapat dari layanan PostgreSQL Render |
| `NODE_VERSION` | `20` | Versi Node.js yang digunakan |

### 3. Penanganan Database
Script build di `package.json` telah dikonfigurasi untuk menjalankan:
1. `prisma generate`: Membuat Prisma Client.
2. `prisma migrate deploy`: Menjalankan migrasi database ke database produksi.
3. `next build`: Membangun aplikasi Next.js.

### 4. Seeding Data (Opsional)
Jika Anda perlu memasukkan data awal (admin default, dll) ke database produksi:
1. Buka tab **Shell** pada Layanan Web di dashboard Render.
2. Jalankan perintah:
   ```bash
   npm run db:seed
   ```

## Catatan Penting
- Karena menggunakan paket **Free Plan** di Render, database akan mati otomatis jika tidak ada aktivitas dalam waktu tertentu (spin down).
- URL aplikasi default akan mengikuti format: `https://joglo-attendance.onrender.com`.

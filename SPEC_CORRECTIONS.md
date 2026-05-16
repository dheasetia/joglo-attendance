# Spec Corrections

Dokumen ini berisi koreksi penting terhadap spesifikasi awal aplikasi Absensi Pegawai Joglo Qur’an.

## 1. Employee Bisa Memiliki Banyak Attendance Group

Satu pegawai tidak selalu hanya memiliki satu jam kerja dalam sehari.

Contoh:
Seorang muhaffizh dapat memiliki beberapa sesi:
- Halaqah Pagi: bakda Shubuh sampai 07.30
- Halaqah Siang: 08.00 sampai 10.30
- Halaqah Sore: 15.30 sampai 16.30
- Halaqah Malam: bakda Isya sampai 21.00

Karena itu, Employee tidak boleh langsung memiliki satu attendanceGroupId.

Gunakan model penghubung:

- EmployeeAttendanceGroup

Relasi:
- Employee hasMany EmployeeAttendanceGroup
- AttendanceGroup hasMany EmployeeAttendanceGroup
- EmployeeAttendanceGroup belongsTo Employee
- EmployeeAttendanceGroup belongsTo AttendanceGroup

## 2. Attendance Dicatat per Employee, Attendance Group, dan Tanggal

Karena satu pegawai bisa memiliki beberapa sesi dalam sehari, maka Attendance harus unique berdasarkan:

- employeeId
- attendanceGroupId
- attendanceDate

Bukan hanya employeeId dan attendanceDate.

## 3. Scan RFID Harus Mencari Sesi yang Sesuai

Saat pegawai scan RFID, sistem harus:

1. Mencari RFID card.
2. Mencari employee.
3. Mengambil semua attendance group aktif milik employee.
4. Mencari attendance group yang sesuai dengan waktu scan.
5. Menentukan scan sebagai check-in atau check-out.
6. Menyimpan attendance.
7. Menyimpan attendance log.

## 4. Employee Memiliki Foto

Employee harus memiliki field:

- photoUrl

Foto digunakan untuk:
- halaman daftar pegawai
- detail pegawai
- halaman kiosk RFID setelah scan berhasil

Jika foto tidak tersedia, tampilkan avatar/default placeholder.

## 5. Route Root

Route "/" tidak boleh kosong.

Aturan:
- Jika user belum login, redirect ke "/login".
- Jika user sudah login, redirect ke "/dashboard".

## 6. Pola UI Master Data

Halaman master data seperti Department, Employee, AttendanceGroup, RfidCard, LeaveRecord, dan lainnya menggunakan pola:

- Table dengan pagination.
- Tombol "Tambah" di kanan atas.
- Create menggunakan modal jika form sederhana.
- Edit menggunakan modal jika form sederhana.
- View menggunakan modal jika data sederhana.
- Form besar boleh menggunakan halaman sendiri.
- Setelah submit berhasil:
    - modal tertutup
    - toast sukses tampil
    - table refresh otomatis
- Setiap row memiliki tombol action icon-only:
    - lihat
    - edit
    - delete
- Setiap icon wajib memiliki tooltip.
- Delete menggunakan confirmation modal khas Tailwind/shadcn.

## 7. Halaman Kiosk RFID

Setelah scan RFID:
- tampilkan foto pegawai
- tampilkan nama pegawai
- tampilkan departemen
- tampilkan grup/sesi absensi
- tampilkan jam scan
- tampilkan status scan
- input UID dikosongkan
- cursor langsung focus kembali ke input UID

Hal ini penting agar proses scan pegawai berikutnya cepat.
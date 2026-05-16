# Database Plan

Aplikasi Absensi Pegawai Joglo Qur’an menggunakan database relational dengan Prisma ORM.

## Main Models

Model utama:

1. User
2. Department
3. Employee
4. AttendanceGroup
5. EmployeeAttendanceGroup
6. RfidCard
7. Attendance
8. AttendanceLog
9. LeaveRecord

---

## 1. User

User digunakan hanya untuk admin dan pimpinan.

Pegawai biasa tidak login.

### Fields

- id
- name
- email
- password
- role
- isActive
- createdAt
- updatedAt

### Roles

- SUPER_ADMIN
- ADMIN
- LEADER

---

## 2. Department

Department adalah unit/bagian kerja.

Contoh:
- Tahfidz
- Diniyyah
- Kepengasuhan
- Kantor
- Dapur
- Kebersihan
- Keamanan

### Fields

- id
- name
- description
- isActive
- createdAt
- updatedAt

### Relations

- Department hasMany Employee

---

## 3. Employee

Employee adalah data pegawai/pengajar/musyrif/staf.

Pegawai tidak wajib memiliki akun login.

### Fields

- id
- employeeNumber
- name
- photoUrl
- phone
- position
- employeeType
- isActive
- notes
- departmentId
- createdAt
- updatedAt

### Relations

- Employee belongsTo Department
- Employee hasMany EmployeeAttendanceGroup
- Employee hasMany RfidCard
- Employee hasMany Attendance
- Employee hasMany AttendanceLog
- Employee hasMany LeaveRecord

### Notes

Employee tidak memiliki attendanceGroupId langsung karena satu employee dapat memiliki banyak attendance group.

---

## 4. AttendanceGroup

AttendanceGroup merepresentasikan satu sesi absensi.

Contoh:
- Halaqah Pagi
- Halaqah Siang
- Halaqah Sore
- Halaqah Malam
- Staf Kantor
- Musyrif Malam

### Fields

- id
- name
- checkInStart
- checkInEnd
- startTime
- lateToleranceMinutes
- endTime
- checkOutStart
- checkOutEnd
- activeDays
- isOvernightShift
- isActive
- notes
- createdAt
- updatedAt

### Field Explanation

- checkInStart: batas awal boleh check-in
- checkInEnd: batas akhir boleh check-in
- startTime: jam mulai tugas
- lateToleranceMinutes: toleransi keterlambatan dalam menit
- endTime: jam selesai tugas
- checkOutStart: batas awal boleh check-out
- checkOutEnd: batas akhir boleh check-out
- activeDays: hari aktif dalam format JSON
- isOvernightShift: true jika sesi melewati tengah malam

### Relations

- AttendanceGroup hasMany EmployeeAttendanceGroup
- AttendanceGroup hasMany Attendance

---

## 5. EmployeeAttendanceGroup

Model penghubung antara Employee dan AttendanceGroup.

Digunakan karena satu employee dapat memiliki banyak sesi absensi.

### Fields

- id
- employeeId
- attendanceGroupId
- isActive
- effectiveStartDate
- effectiveEndDate
- notes
- createdAt
- updatedAt

### Relations

- EmployeeAttendanceGroup belongsTo Employee
- EmployeeAttendanceGroup belongsTo AttendanceGroup

### Constraint

Unique:
- employeeId + attendanceGroupId

---

## 6. RfidCard

RfidCard menyimpan UID kartu RFID.

### Fields

- id
- uid
- employeeId
- isActive
- issuedAt
- disabledAt
- notes
- createdAt
- updatedAt

### Relations

- RfidCard belongsTo Employee

### Rules

- UID harus unique.
- Satu employee sebaiknya hanya memiliki satu kartu aktif.
- Jika kartu hilang, kartu lama dinonaktifkan dan kartu baru dibuat.
- Kartu yang tidak aktif tidak boleh digunakan untuk absensi.

---

## 7. Attendance

Attendance menyimpan data absensi hasil check-in dan check-out.

### Fields

- id
- employeeId
- attendanceGroupId
- attendanceDate
- checkInAt
- checkOutAt
- status
- lateMinutes
- source
- notes
- createdAt
- updatedAt

### Status

- PRESENT
- LATE
- PERMISSION
- SICK
- LEAVE
- ALPHA

### Source

Default:
- rfid

### Relations

- Attendance belongsTo Employee
- Attendance belongsTo AttendanceGroup
- Attendance hasMany AttendanceLog

### Constraint

Unique:
- employeeId + attendanceGroupId + attendanceDate

Alasan:
Satu pegawai dapat memiliki beberapa attendance dalam satu hari selama attendanceGroup berbeda.

---

## 8. AttendanceLog

AttendanceLog menyimpan semua scan RFID, baik berhasil maupun gagal.

### Fields

- id
- scannedUid
- employeeId
- attendanceId
- attendanceGroupId
- scannedAt
- result
- message
- openedByUserId
- createdAt

### Result

- CHECK_IN_SUCCESS
- CHECK_OUT_SUCCESS
- UNKNOWN_CARD
- INACTIVE_CARD
- INACTIVE_EMPLOYEE
- NO_ACTIVE_ATTENDANCE_GROUP
- OUTSIDE_ATTENDANCE_WINDOW
- DUPLICATE_CHECK_IN
- DUPLICATE_CHECK_OUT
- CHECK_OUT_WITHOUT_CHECK_IN
- OVERLAPPING_ATTENDANCE_GROUP
- ERROR

### Relations

- AttendanceLog belongsTo Employee nullable
- AttendanceLog belongsTo Attendance nullable
- AttendanceLog belongsTo AttendanceGroup nullable
- AttendanceLog belongsTo User as openedByUser nullable

### Rules

Setiap scan RFID wajib masuk AttendanceLog.

---

## 9. LeaveRecord

LeaveRecord digunakan untuk input izin, sakit, dan cuti oleh admin.

### Fields

- id
- employeeId
- startDate
- endDate
- type
- status
- reason
- approvedByUserId
- notes
- createdAt
- updatedAt

### Type

- PERMISSION
- SICK
- LEAVE

### Status

Untuk MVP:
- APPROVED

Tidak perlu approval workflow dulu.

### Relations

- LeaveRecord belongsTo Employee
- LeaveRecord belongsTo User as approvedByUser nullable

---

## Relationship Summary

Department 1──n Employee

Employee 1──n EmployeeAttendanceGroup  
AttendanceGroup 1──n EmployeeAttendanceGroup

Employee 1──n RfidCard

Employee 1──n Attendance  
AttendanceGroup 1──n Attendance

Attendance 1──n AttendanceLog

Employee 1──n AttendanceLog  
AttendanceGroup 1──n AttendanceLog  
User 1──n AttendanceLog as openedByUser

Employee 1──n LeaveRecord  
User 1──n LeaveRecord as approvedByUser

## Employee Photo Upload

Employee memiliki field `photoUrl`.

Field ini menyimpan URL/path file gambar hasil upload.

Untuk MVP, file foto pegawai disimpan di:

/public/uploads/employees/

Contoh nilai `photoUrl`:

/uploads/employees/employee-abc123.jpg

Rules:
- photoUrl nullable.
- Jika foto tidak tersedia, UI menampilkan avatar/default placeholder.
- Upload foto dilakukan dari form create/edit employee.
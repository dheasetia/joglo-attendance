# Business Rules

## General Concept

Aplikasi digunakan untuk absensi pegawai dan pengajar Pondok Pesantren Joglo Qur’an menggunakan kartu RFID.

RFID reader bekerja seperti keyboard. Ketika kartu ditempelkan, UID kartu masuk ke input pada halaman kiosk RFID.

Pegawai tidak login. Admin login dan membuka halaman kiosk RFID di komputer kantor.

---

## Root URL

Route "/" tidak boleh kosong.

Rules:
- Jika user belum login, redirect ke "/login".
- Jika user sudah login, redirect ke "/dashboard".

---

## User and Role

User hanya untuk admin dan pimpinan.

Roles:
- SUPER_ADMIN
- ADMIN
- LEADER

Access:
- SUPER_ADMIN: full access
- ADMIN: manage operational data and open RFID kiosk
- LEADER: view dashboard and reports only

Pegawai tidak memiliki login untuk MVP.

---

## Employee

Employee adalah pegawai, pengajar, musyrif, atau staf.

Employee memiliki:
- department
- photoUrl
- one or more attendance groups
- one or more RFID cards

Employee tidak memiliki attendanceGroupId langsung.

---

## Multiple Attendance Groups per Employee

Satu employee dapat memiliki lebih dari satu attendance group aktif.

Contoh muhaffizh:
- Halaqah Pagi
- Halaqah Siang
- Halaqah Sore
- Halaqah Malam

Rules:
- AttendanceGroup merepresentasikan satu sesi absensi.
- Employee dihubungkan ke AttendanceGroup melalui EmployeeAttendanceGroup.
- Satu employee dapat memiliki beberapa Attendance dalam satu hari selama attendanceGroup berbeda.
- Attendance unique berdasarkan employeeId + attendanceGroupId + attendanceDate.

---

## Attendance Group

AttendanceGroup menentukan aturan absensi untuk satu sesi.

Field utama:
- checkInStart
- checkInEnd
- startTime
- lateToleranceMinutes
- endTime
- checkOutStart
- checkOutEnd
- activeDays
- isOvernightShift

Example:
Halaqah Siang:
- checkInStart: 07.30
- checkInEnd: 08.15
- startTime: 08.00
- lateToleranceMinutes: 10
- endTime: 10.30
- checkOutStart: 10.15
- checkOutEnd: 11.00

---

## RFID Scan Flow

When UID is scanned:

1. Validate UID is not empty.
2. Find active RfidCard by UID.
3. If not found, create AttendanceLog with UNKNOWN_CARD.
4. If card inactive, create AttendanceLog with INACTIVE_CARD.
5. Find Employee.
6. If employee inactive, create AttendanceLog with INACTIVE_EMPLOYEE.
7. Find all active EmployeeAttendanceGroup records for the employee.
8. Find the attendance group matching current scan time.
9. If no group matches, create AttendanceLog with OUTSIDE_ATTENDANCE_WINDOW.
10. If one group matches, process check-in or check-out.
11. If more than one group matches, handle carefully and log OVERLAPPING_ATTENDANCE_GROUP if needed.
12. Return scan result to kiosk page.

---

## Matching Attendance Group

System must find which AttendanceGroup matches the current scan time.

A scan can match:
- check-in window
- check-out window

Priority:
1. If there is an existing attendance for a group with checkInAt filled and checkOutAt empty, and current time is inside that group's check-out window, treat scan as check-out.
2. Otherwise, if current time is inside a check-in window, treat scan as check-in.
3. If no match, return OUTSIDE_ATTENDANCE_WINDOW.

For MVP, admin should avoid overlapping attendance windows for the same employee.

---

## Check-in Rules

A scan is check-in if:
- current time is within checkInStart and checkInEnd
- employee has active assignment to the matching AttendanceGroup
- attendance for employee + attendanceGroup + attendanceDate does not already have checkInAt

Status:
- PRESENT if scan time <= startTime + lateToleranceMinutes
- LATE if scan time > startTime + lateToleranceMinutes

lateMinutes:
- calculated from startTime + lateToleranceMinutes
- if not late, lateMinutes = 0

Duplicate:
- If checkInAt already exists, do not create duplicate check-in.
- Create AttendanceLog with DUPLICATE_CHECK_IN.

---

## Check-out Rules

A scan is check-out if:
- current time is within checkOutStart and checkOutEnd
- employee has active assignment to matching AttendanceGroup
- attendance already has checkInAt
- attendance does not have checkOutAt

If attendance does not have checkInAt:
- do not create check-out
- create AttendanceLog with CHECK_OUT_WITHOUT_CHECK_IN

If checkOutAt already exists:
- do not overwrite
- create AttendanceLog with DUPLICATE_CHECK_OUT

---

## Outside Attendance Window

If UID is valid and employee is active but current time does not match any check-in or check-out window:
- do not create Attendance
- create AttendanceLog with OUTSIDE_ATTENDANCE_WINDOW
- show message: "Scan di luar waktu absensi."

---

## Overnight Shift

For attendance group with isOvernightShift = true:
- check-in happens at night
- check-out may happen the next morning
- attendanceDate should belong to the work date, not simply the calendar date of scan

Example:
- Monday 20.05 check-in
- Tuesday 06.05 check-out
- attendanceDate remains Monday

---

## RFID Kiosk Behavior

The kiosk page:
- can only be opened by SUPER_ADMIN or ADMIN
- has one UID input
- UID input must autofocus
- RFID reader enters UID into input
- Enter submits the UID
- after submit, input is cleared
- after submit, cursor focuses back to input
- last scan result appears clearly

After successful scan, show:
- employee photo
- employee name
- department
- attendance group/session
- scan time
- scan status
- late minutes if any

If photoUrl is empty:
- show default avatar placeholder

---

## Attendance Logs

Every scan must create AttendanceLog.

This includes:
- successful check-in
- successful check-out
- unknown card
- inactive card
- inactive employee
- duplicate check-in
- duplicate check-out
- scan outside attendance window
- scan without matching attendance group
- error

---

## Leave Records

For MVP:
- leave records are input by admin
- no online request
- no approval workflow
- status is APPROVED

Types:
- PERMISSION = izin
- SICK = sakit
- LEAVE = cuti

LeaveRecord is used in daily and monthly reports.

---

## Alpha Calculation

For MVP, ALPHA is not created automatically every day.

Alpha is calculated in report:
If a date is active according to the employee's AttendanceGroup,
and there is no Attendance,
and there is no approved LeaveRecord,
then count as ALPHA.

---

## Manual Correction

For MVP:
- Admin can view attendance records.
- Manual edit can be added later if needed.
- If manual edit is added, it must include notes/reason.

---

## Out of Scope

Do not build these in MVP:
- mobile app
- employee login
- GPS attendance
- face recognition
- payroll
- WhatsApp notification
- online leave approval
- national holiday calendar

## Employee Photo Upload

Saat membuat atau mengedit Employee, admin dapat mengupload foto pegawai.

Rules:
- File harus berupa gambar.
- Format yang diizinkan: jpg, jpeg, png, webp.
- Ukuran maksimal file: 2 MB.
- File disimpan ke folder public uploads untuk MVP.
- Field photoUrl menyimpan path file gambar.
- Jika employee sudah memiliki foto dan admin upload foto baru, photoUrl diganti dengan path file baru.
- Jika admin tidak upload foto baru saat edit, photoUrl lama tetap digunakan.
- Jika employee tidak memiliki photoUrl, tampilkan avatar/default placeholder.

Foto employee digunakan pada:
- table Employee
- detail Employee
- halaman Kiosk RFID setelah scan berhasil
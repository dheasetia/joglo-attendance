# UI Structure

## Design Principle

UI harus sederhana, ringan, bersih, dan mudah digunakan oleh admin pondok.

Gunakan:
- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- lucide-react icons
- toast notification

UI label menggunakan bahasa Indonesia.

Code, model, variable, function, dan route menggunakan bahasa Inggris.

---

## Main Routes

- /login
- /dashboard
- /departments
- /employees
- /attendance-groups
- /rfid-cards
- /attendances
- /attendance-logs
- /leave-records
- /reports/daily
- /reports/monthly
- /kiosk/rfid-attendance

Root route:
- "/" redirects to "/login" if unauthenticated
- "/" redirects to "/dashboard" if authenticated

---

## Dashboard Layout

Dashboard area contains:
- sidebar
- topbar
- main content area

Sidebar menu:
1. Dashboard
2. Departemen
3. Pegawai
4. Grup Absensi
5. Kartu RFID
6. Absensi
7. Log RFID
8. Izin/Sakit/Cuti
9. Rekap Harian
10. Rekap Bulanan
11. Halaman RFID

---

## Data Table Pattern

Halaman master data menggunakan pola:

1. Page header
  - title
  - short description
  - "Tambah" button on top right

2. Table
  - pagination
  - search or filter if needed
  - clean spacing
  - badge for status
  - row actions icon-only

3. Row actions
  - View icon
  - Edit icon
  - Delete icon
  - no text
  - each icon has tooltip

4. Create
  - button "Tambah" opens modal if form is simple
  - submit closes modal
  - success toast appears
  - table refreshes automatically

5. Edit
  - modal if form is simple
  - dedicated page if form is large

6. View
  - modal if details are simple
  - dedicated page if details are large

7. Delete
  - confirmation modal
  - use shadcn AlertDialog or Tailwind-based modal
  - button "Batal"
  - button "Hapus"
  - after delete success, toast appears and table refreshes

---

## Modal vs Dedicated Page

Use modal for:
- Department
- RfidCard
- LeaveRecord
- simple AttendanceGroup

Use dedicated page or large modal for:
- Employee
- Employee with photo
- Employee with multiple attendance groups
- complex report pages

---

## Department Page

Route:
- /departments

Main UI:
- table with pagination
- button "Tambah"
- modal create/edit
- modal view
- delete confirmation

Columns:
- name
- description
- status
- actions

---

## Attendance Group Page

Route:
- /attendance-groups

Main UI:
- table with pagination
- button "Tambah"
- modal create/edit or dedicated page if form becomes large
- delete confirmation

Columns:
- name
- startTime
- endTime
- activeDays
- isOvernightShift
- status
- actions

---

## Employee Page

Route:
- /employees

Main UI:
- table with pagination
- button "Tambah"
- view/edit may use dedicated page because employee has photo and multiple attendance groups

Columns:
- photo/avatar
- employeeNumber
- name
- department
- position
- employeeType
- active attendance groups count
- status
- actions

Employee form:
- employeeNumber
- name
- photoUrl
- phone
- position
- employeeType
- department
- attendance groups multi-select
- isActive
- notes

---

## RFID Card Page

Route:
- /rfid-cards

Main UI:
- table with pagination
- button "Tambah"
- modal create/edit
- delete confirmation

Columns:
- uid
- employee name
- department
- status
- issuedAt
- disabledAt
- actions

---

## Leave Record Page

Route:
- /leave-records

Main UI:
- table with pagination
- button "Tambah"
- modal create/edit
- delete confirmation

Columns:
- employee name
- department
- type
- startDate
- endDate
- status
- actions

---

## Attendance Page

Route:
- /attendances

Main UI:
- table with pagination
- filters:
  - date
  - department
  - attendance group
  - status

Columns:
- attendanceDate
- employee name
- department
- attendance group
- checkInAt
- checkOutAt
- status
- lateMinutes
- source

---

## Attendance Log Page

Route:
- /attendance-logs

Main UI:
- table with pagination
- filters:
  - date
  - UID
  - result
  - employee

Columns:
- scannedAt
- scannedUid
- employee name
- attendance group
- result
- message
- openedByUser

---

## Kiosk RFID Page

Route:
- /kiosk/rfid-attendance

Access:
- SUPER_ADMIN
- ADMIN

UI:
- full page clean layout
- application title
- current date and time
- UID input
- last scan result panel
- last 10 scans table/list

Input behavior:
- autofocus on load
- submit on Enter
- clear input after submit
- refocus input after submit

Last scan result:
- employee photo or placeholder
- employee name
- department
- attendance group/session
- check type
- status
- scan time
- late minutes if any
- clear error if failed

The page must support fast consecutive scans.


## Table Action Icon Style

Semua tombol action di setiap row table menggunakan icon-only button.

Actions:
- Lihat
- Edit
- Hapus

Rules:
- Icon tidak berwarna.
- Gunakan warna netral/default, misalnya text-muted-foreground atau text-foreground.
- Jangan gunakan icon berwarna biru, hijau, merah, atau warna khusus lain.
- Warna bahaya untuk delete hanya boleh muncul pada confirmation modal atau hover state yang sangat halus jika diperlukan.
- Tombol tidak memakai text.
- Setiap icon wajib memiliki tooltip.

Recommended icons from lucide-react:
- Lihat: Eye
- Edit: Pencil
- Hapus: Trash2
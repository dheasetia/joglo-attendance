# Test Scenarios

## Test 1: Root Redirect Unauthenticated

Steps:
1. Open "/".
2. User is not logged in.

Expected:
- redirected to "/login"

---

## Test 2: Root Redirect Authenticated

Steps:
1. Login as SUPER_ADMIN.
2. Open "/".

Expected:
- redirected to "/dashboard"

---

## Test 3: Unknown RFID Card

Steps:
1. Open kiosk page as ADMIN.
2. Enter UID: UNKNOWN001.
3. Press Enter.

Expected:
- no Attendance created
- AttendanceLog created with UNKNOWN_CARD
- kiosk shows "Kartu tidak dikenal"
- input cleared and refocused

---

## Test 4: Inactive Card

Steps:
1. Create employee.
2. Create RFID card with isActive false.
3. Scan UID.

Expected:
- no Attendance created
- AttendanceLog created with INACTIVE_CARD
- kiosk shows card inactive message
- input cleared and refocused

---

## Test 5: Employee Has Multiple Attendance Groups

Setup:
Employee: Ustadz Ahmad
Attendance groups:
- Halaqah Pagi
- Halaqah Siang
- Halaqah Sore
- Halaqah Malam

Steps:
1. Assign all groups to employee.
2. Scan UID during Halaqah Pagi check-in window.

Expected:
- Attendance created for Halaqah Pagi only
- no Attendance created for other groups
- AttendanceLog includes attendanceGroupId for Halaqah Pagi

---

## Test 6: Check-in Present

Setup:
AttendanceGroup:
- startTime: 08.00
- lateToleranceMinutes: 10
- checkInStart: 07.30
- checkInEnd: 08.30

Steps:
1. Scan at 08.05.

Expected:
- Attendance status PRESENT
- lateMinutes = 0
- AttendanceLog CHECK_IN_SUCCESS

---

## Test 7: Check-in Late

Setup:
AttendanceGroup:
- startTime: 08.00
- lateToleranceMinutes: 10

Steps:
1. Scan at 08.25.

Expected:
- Attendance status LATE
- lateMinutes = 15
- AttendanceLog CHECK_IN_SUCCESS

Reason:
Tolerance ends at 08.10. Scan at 08.25 means 15 minutes late.

---

## Test 8: Duplicate Check-in

Steps:
1. Scan once during check-in window.
2. Scan again during the same check-in window.

Expected:
- only one Attendance exists
- second scan creates AttendanceLog DUPLICATE_CHECK_IN
- kiosk shows "Anda sudah check-in"

---

## Test 9: Check-out Success

Setup:
Employee already checked in.

Steps:
1. Scan during check-out window.

Expected:
- Attendance checkOutAt filled
- AttendanceLog CHECK_OUT_SUCCESS
- kiosk shows check-out success
- input refocused

---

## Test 10: Check-out Without Check-in

Steps:
1. Employee has no check-in.
2. Scan during check-out window.

Expected:
- no checkOutAt created
- AttendanceLog CHECK_OUT_WITHOUT_CHECK_IN
- kiosk shows clear error

---

## Test 11: Duplicate Check-out

Steps:
1. Employee checks in.
2. Employee checks out.
3. Employee scans again during check-out window.

Expected:
- checkOutAt is not overwritten
- AttendanceLog DUPLICATE_CHECK_OUT
- kiosk shows "Absensi sesi ini sudah lengkap"

---

## Test 12: Outside Attendance Window

Steps:
1. Scan valid UID outside all employee attendance group windows.

Expected:
- no Attendance created
- AttendanceLog OUTSIDE_ATTENDANCE_WINDOW
- kiosk shows "Scan di luar waktu absensi"

---

## Test 13: Overnight Shift

Setup:
AttendanceGroup:
- name: Musyrif Malam
- isOvernightShift: true
- startTime: 20.00
- endTime: 06.00
- checkInStart: 19.00
- checkInEnd: 21.00
- checkOutStart: 05.00
- checkOutEnd: 07.00

Steps:
1. Scan Monday 20.05.
2. Scan Tuesday 06.05.

Expected:
- one Attendance record
- attendanceDate is Monday
- checkInAt Monday 20.05
- checkOutAt Tuesday 06.05

---

## Test 14: Kiosk Shows Employee Photo

Setup:
Employee has photoUrl.

Steps:
1. Scan valid RFID.

Expected:
- kiosk shows employee photo
- kiosk shows employee name
- kiosk shows department
- kiosk shows attendance group
- kiosk shows scan result

---

## Test 15: Kiosk Refocus

Steps:
1. Open kiosk.
2. Scan UID.
3. Wait result displayed.

Expected:
- input is empty
- cursor is focused in UID input
- next scan can happen immediately
## Test: Create Employee With Photo

Steps:
1. Login as SUPER_ADMIN or ADMIN.
2. Open Employee page.
3. Click Tambah.
4. Fill employee data.
5. Upload a valid jpg/png/webp photo under 2 MB.
6. Submit.

Expected:
- employee is created
- image file is uploaded
- employee.photoUrl stores uploaded image path
- success toast appears
- employee table shows the photo

---

## Test: Create Employee Without Photo

Steps:
1. Create employee without uploading photo.

Expected:
- employee is created
- photoUrl is null
- UI shows avatar placeholder

---

## Test: Reject Invalid Photo Format

Steps:
1. Open employee create/edit form.
2. Upload a non-image file, for example PDF.

Expected:
- upload is rejected
- clear validation message appears
- employee is not saved with invalid photo

---

## Test: Reject Large Photo

Steps:
1. Upload image larger than 2 MB.

Expected:
- upload is rejected
- clear validation message appears

---

## Test: Edit Employee Without Changing Photo

Steps:
1. Employee already has photo.
2. Edit employee data.
3. Do not upload new photo.
4. Submit.

Expected:
- employee data updated
- old photoUrl remains unchanged

---

## Test: Edit Employee With New Photo

Steps:
1. Employee already has photo.
2. Edit employee.
3. Upload new valid photo.
4. Submit.

Expected:
- new image uploaded
- employee.photoUrl updated to new image path
- employee table shows new photo
- kiosk shows new photo after scan
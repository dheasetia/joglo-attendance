# Acceptance Criteria

## General

Project is acceptable if:
- routes are protected correctly
- UI labels are in Indonesian
- code names use English
- business logic is not placed inside React components
- every RFID scan is logged
- employee can have multiple attendance groups
- kiosk input refocuses after every scan

---

## Auth

Auth is done if:
- admin can login with email and password
- unauthenticated user cannot access dashboard
- unauthenticated user cannot access kiosk
- LEADER cannot open kiosk page
- SUPER_ADMIN and ADMIN can open kiosk page
- "/" redirects to "/login" or "/dashboard" based on auth status

---

## Department

Department module is done if:
- admin can see department table
- table has pagination
- admin can create department from modal
- admin can edit department
- admin can view department
- admin can delete department with confirmation
- delete is blocked if department is used by employee
- after create/update/delete, toast appears and table refreshes

---

## Attendance Group

AttendanceGroup module is done if:
- admin can see table with pagination
- admin can create attendance group
- admin can edit attendance group
- admin can view attendance group
- admin can delete attendance group with confirmation
- activeDays can store multiple days
- overnight shift flag can be set
- validation prevents invalid time windows where possible
- labels are in Indonesian

---

## Employee

Employee module is done if:
- admin can see employee table with pagination
- table shows employee photo/avatar
- admin can create employee
- admin can edit employee
- admin can view employee
- admin can assign more than one attendance group to employee
- employee has photoUrl field
- employee can be active/inactive
- employee does not require login
- table shows number or list of active attendance groups

---

## RFID Card

RFID Card module is done if:
- admin can see RFID card table with pagination
- admin can create RFID card
- uid is unique
- admin can assign card to active employee
- inactive card cannot be used for attendance
- card can be disabled
- table shows employee and department
- create/edit uses modal if simple

---

## Kiosk RFID

Kiosk RFID page is done if:
- only SUPER_ADMIN and ADMIN can open the page
- employee does not login
- input UID autofocuses
- pressing Enter submits UID
- successful scan shows employee photo
- successful scan shows employee name
- successful scan shows department
- successful scan shows attendance group/session
- successful scan shows scan time and status
- failed scan shows clear error message
- input is cleared after scan
- input focus returns after scan
- last 10 scan logs are shown
- consecutive scans can be done quickly

---

## Attendance Service

AttendanceService is done if:
- unknown UID is logged
- inactive card is logged
- inactive employee is logged
- no active attendance group is logged
- outside attendance window is logged
- matching attendance group is selected from employee's active groups
- check-in is created correctly
- check-out is created correctly
- duplicate check-in is rejected and logged
- duplicate check-out is rejected and logged
- late minutes are calculated correctly
- overnight shift is handled
- Attendance unique key is employeeId + attendanceGroupId + attendanceDate

---

## Attendance Log

AttendanceLog module is done if:
- every scan appears in log table
- log includes scanned UID
- log includes employee if found
- log includes attendance group if matched
- log includes result
- log includes message
- log includes openedByUser if available
- log can be filtered

---

## Daily Report

Daily report is done if:
- admin can filter by date
- admin can filter by department
- admin can filter by attendance group
- admin can filter by status
- report shows attendance per employee and session
- summary cards show present, late, permission, sick, leave, and not checked-in

---

## Monthly Report

Monthly report is done if:
- admin can filter by month and year
- admin can filter by department
- admin can filter by attendance group
- report shows per employee:
    - present
    - late
    - total late minutes
    - permission
    - sick
    - leave
    - alpha
- alpha is calculated from activeDays, Attendance, and LeaveRecord

## Employee Photo Upload

Employee photo upload is done if:
- admin can upload employee photo when creating employee
- admin can upload new photo when editing employee
- uploaded file is validated as image
- allowed formats are jpg, jpeg, png, and webp
- max file size is 2 MB
- uploaded file is stored correctly
- employee.photoUrl stores the uploaded image path
- old photo remains if admin edits employee without uploading a new photo
- employee table shows photo/avatar
- kiosk RFID page shows employee photo after successful scan
- avatar placeholder appears when employee has no photo

## Table Action Icons

Table action icons are done if:
- view/edit/delete actions use icon-only buttons
- icons have no custom color
- icons use neutral/default color
- every icon has tooltip
- no action button uses text label
- delete confirmation still clearly communicates destructive action
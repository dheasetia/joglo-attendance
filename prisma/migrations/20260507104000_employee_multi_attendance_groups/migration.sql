-- CreateTable
CREATE TABLE "EmployeeAttendanceGroup" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "attendanceGroupId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmployeeAttendanceGroup_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN "photoUrl" TEXT;

-- DropIndex
DROP INDEX "Attendance_employeeId_attendanceDate_key";

-- CreateIndex
CREATE UNIQUE INDEX "EmployeeAttendanceGroup_employeeId_attendanceGroupId_key" ON "EmployeeAttendanceGroup"("employeeId", "attendanceGroupId");

-- CreateIndex
CREATE INDEX "EmployeeAttendanceGroup_employeeId_idx" ON "EmployeeAttendanceGroup"("employeeId");

-- CreateIndex
CREATE INDEX "EmployeeAttendanceGroup_attendanceGroupId_idx" ON "EmployeeAttendanceGroup"("attendanceGroupId");

-- CreateIndex
CREATE UNIQUE INDEX "Attendance_employeeId_attendanceGroupId_attendanceDate_key" ON "Attendance"("employeeId", "attendanceGroupId", "attendanceDate");

-- AddForeignKey
ALTER TABLE "EmployeeAttendanceGroup" ADD CONSTRAINT "EmployeeAttendanceGroup_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeAttendanceGroup" ADD CONSTRAINT "EmployeeAttendanceGroup_attendanceGroupId_fkey" FOREIGN KEY ("attendanceGroupId") REFERENCES "AttendanceGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill deprecated employee.attendanceGroupId into EmployeeAttendanceGroup (idempotent)
INSERT INTO "EmployeeAttendanceGroup" ("id", "employeeId", "attendanceGroupId", "createdAt", "updatedAt")
SELECT CONCAT('eag_', md5(random()::text || clock_timestamp()::text || "id")), "id", "attendanceGroupId", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Employee"
WHERE "attendanceGroupId" IS NOT NULL
ON CONFLICT ("employeeId", "attendanceGroupId") DO NOTHING;

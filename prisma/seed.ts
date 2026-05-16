import { randomBytes, scryptSync } from "node:crypto";
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, UserRole } from "@prisma/client";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL belum diatur di environment.");
}

const pool = new Pool({
  connectionString: databaseUrl,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");

  return `${salt}:${hash}`;
}

async function upsertAdminUser(input: {
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
}) {
  return prisma.user.upsert({
    where: {
      email: input.email,
    },
    update: {
      name: input.name,
      role: input.role,
      isActive: true,
      passwordHash: input.passwordHash,
    },
    create: {
      name: input.name,
      email: input.email,
      role: input.role,
      isActive: true,
      passwordHash: input.passwordHash,
    },
  });
}

async function main() {
  const defaultPassword = "password";

  const [superAdminPasswordHash, adminPasswordHash, leaderPasswordHash] = [
    hashPassword(defaultPassword),
    hashPassword(defaultPassword),
    hashPassword(defaultPassword),
  ];

  const [superAdmin, admin, leader] = await Promise.all([
    upsertAdminUser({
      name: "Super Admin",
      email: "superadmin@jogloquran.test",
      role: UserRole.SUPER_ADMIN,
      passwordHash: superAdminPasswordHash,
    }),
    upsertAdminUser({
      name: "Admin Operasional",
      email: "admin@jogloquran.test",
      role: UserRole.ADMIN,
      passwordHash: adminPasswordHash,
    }),
    upsertAdminUser({
      name: "Leader Monitoring",
      email: "leader@jogloquran.test",
      role: UserRole.LEADER,
      passwordHash: leaderPasswordHash,
    }),
  ]);

  const [departmentTahfidz, departmentKantor, departmentKepengasuhan] = await Promise.all([
    prisma.department.upsert({
      where: {
        code: "THF",
      },
      update: {
        name: "Tahfidz",
        description: "Departemen pembinaan tahfidz.",
        isActive: true,
      },
      create: {
        code: "THF",
        name: "Tahfidz",
        description: "Departemen pembinaan tahfidz.",
        isActive: true,
      },
    }),
    prisma.department.upsert({
      where: {
        code: "KTR",
      },
      update: {
        name: "Kantor",
        description: "Departemen operasional kantor.",
        isActive: true,
      },
      create: {
        code: "KTR",
        name: "Kantor",
        description: "Departemen operasional kantor.",
        isActive: true,
      },
    }),
    prisma.department.upsert({
      where: {
        code: "KPS",
      },
      update: {
        name: "Kepengasuhan",
        description: "Departemen kepengasuhan santri.",
        isActive: true,
      },
      create: {
        code: "KPS",
        name: "Kepengasuhan",
        description: "Departemen kepengasuhan santri.",
        isActive: true,
      },
    }),
  ]);

  const [groupGuruTahfidzSubuh, groupStafKantor, groupMusyrifMalam] = await Promise.all([
    prisma.attendanceGroup.upsert({
      where: {
        id: "seed-attendance-group-guru-tahfidz-subuh",
      },
      update: {
        name: "Guru Tahfidz Subuh",
        checkInTime: "05:00",
        checkOutTime: "12:00",
        checkInWindowStart: "04:30",
        checkInWindowEnd: "06:00",
        checkOutWindowStart: "11:30",
        checkOutWindowEnd: "13:00",
        lateToleranceMinutes: 10,
        activeDays: [1, 2, 3, 4, 5, 6],
        isOvernightShift: false,
        isActive: true,
      },
      create: {
        id: "seed-attendance-group-guru-tahfidz-subuh",
        name: "Guru Tahfidz Subuh",
        checkInTime: "05:00",
        checkOutTime: "12:00",
        checkInWindowStart: "04:30",
        checkInWindowEnd: "06:00",
        checkOutWindowStart: "11:30",
        checkOutWindowEnd: "13:00",
        lateToleranceMinutes: 10,
        activeDays: [1, 2, 3, 4, 5, 6],
        isOvernightShift: false,
        isActive: true,
      },
    }),
    prisma.attendanceGroup.upsert({
      where: {
        id: "seed-attendance-group-staf-kantor",
      },
      update: {
        name: "Staf Kantor",
        checkInTime: "08:00",
        checkOutTime: "16:00",
        checkInWindowStart: "07:30",
        checkInWindowEnd: "09:00",
        checkOutWindowStart: "15:30",
        checkOutWindowEnd: "18:00",
        lateToleranceMinutes: 15,
        activeDays: [1, 2, 3, 4, 5],
        isOvernightShift: false,
        isActive: true,
      },
      create: {
        id: "seed-attendance-group-staf-kantor",
        name: "Staf Kantor",
        checkInTime: "08:00",
        checkOutTime: "16:00",
        checkInWindowStart: "07:30",
        checkInWindowEnd: "09:00",
        checkOutWindowStart: "15:30",
        checkOutWindowEnd: "18:00",
        lateToleranceMinutes: 15,
        activeDays: [1, 2, 3, 4, 5],
        isOvernightShift: false,
        isActive: true,
      },
    }),
    prisma.attendanceGroup.upsert({
      where: {
        id: "seed-attendance-group-musyrif-malam",
      },
      update: {
        name: "Musyrif Malam",
        checkInTime: "19:00",
        checkOutTime: "05:00",
        checkInWindowStart: "18:30",
        checkInWindowEnd: "21:00",
        checkOutWindowStart: "04:30",
        checkOutWindowEnd: "06:30",
        lateToleranceMinutes: 15,
        activeDays: [1, 2, 3, 4, 5, 6, 0],
        isOvernightShift: true,
        isActive: true,
      },
      create: {
        id: "seed-attendance-group-musyrif-malam",
        name: "Musyrif Malam",
        checkInTime: "19:00",
        checkOutTime: "05:00",
        checkInWindowStart: "18:30",
        checkInWindowEnd: "21:00",
        checkOutWindowStart: "04:30",
        checkOutWindowEnd: "06:30",
        lateToleranceMinutes: 15,
        activeDays: [1, 2, 3, 4, 5, 6, 0],
        isOvernightShift: true,
        isActive: true,
      },
    }),
  ]);

  const employees = await Promise.all([
    prisma.employee.upsert({
      where: { employeeCode: "PGW-0001" },
      update: {
        fullName: "Ustadz Ahmad Tahfidz",
        departmentId: departmentTahfidz.id,
        attendanceGroupId: groupGuruTahfidzSubuh.id,
        userId: null,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
      create: {
        employeeCode: "PGW-0001",
        fullName: "Ustadz Ahmad Tahfidz",
        departmentId: departmentTahfidz.id,
        attendanceGroupId: groupGuruTahfidzSubuh.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
    }),
    prisma.employee.upsert({
      where: { employeeCode: "PGW-0002" },
      update: {
        fullName: "Ustadzah Siti Hafsah",
        departmentId: departmentTahfidz.id,
        attendanceGroupId: groupGuruTahfidzSubuh.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
      create: {
        employeeCode: "PGW-0002",
        fullName: "Ustadzah Siti Hafsah",
        departmentId: departmentTahfidz.id,
        attendanceGroupId: groupGuruTahfidzSubuh.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
    }),
    prisma.employee.upsert({
      where: { employeeCode: "PGW-0003" },
      update: {
        fullName: "Bapak Rudi Kantor",
        departmentId: departmentKantor.id,
        attendanceGroupId: groupStafKantor.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
      create: {
        employeeCode: "PGW-0003",
        fullName: "Bapak Rudi Kantor",
        departmentId: departmentKantor.id,
        attendanceGroupId: groupStafKantor.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
    }),
    prisma.employee.upsert({
      where: { employeeCode: "PGW-0004" },
      update: {
        fullName: "Ibu Lina Administrasi",
        departmentId: departmentKantor.id,
        attendanceGroupId: groupStafKantor.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
      create: {
        employeeCode: "PGW-0004",
        fullName: "Ibu Lina Administrasi",
        departmentId: departmentKantor.id,
        attendanceGroupId: groupStafKantor.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
    }),
    prisma.employee.upsert({
      where: { employeeCode: "PGW-0005" },
      update: {
        fullName: "Akhi Fajar Musyrif",
        departmentId: departmentKepengasuhan.id,
        attendanceGroupId: groupMusyrifMalam.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
      create: {
        employeeCode: "PGW-0005",
        fullName: "Akhi Fajar Musyrif",
        departmentId: departmentKepengasuhan.id,
        attendanceGroupId: groupMusyrifMalam.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
    }),
    prisma.employee.upsert({
      where: { employeeCode: "PGW-0006" },
      update: {
        fullName: "Akhi Salman Musyrif",
        departmentId: departmentKepengasuhan.id,
        attendanceGroupId: groupMusyrifMalam.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
      create: {
        employeeCode: "PGW-0006",
        fullName: "Akhi Salman Musyrif",
        departmentId: departmentKepengasuhan.id,
        attendanceGroupId: groupMusyrifMalam.id,
        employmentStatus: "ACTIVE",
        isActive: true,
      },
    }),
  ]);

  const demoUids = ["RFID001", "RFID002", "RFID003", "RFID004", "RFID005", "RFID006"];

  await Promise.all(
    employees.map((employee, index) =>
      prisma.rfidCard.upsert({
        where: {
          uid: demoUids[index],
        },
        update: {
          employeeId: employee.id,
          status: "ACTIVE",
          revokedAt: null,
        },
        create: {
          uid: demoUids[index],
          employeeId: employee.id,
          status: "ACTIVE",
        },
      }),
    ),
  );

  console.log("Seed database berhasil dijalankan.");
  console.log("Akun admin default:");
  console.log(`- ${superAdmin.role}: ${superAdmin.email}`);
  console.log(`- ${admin.role}: ${admin.email}`);
  console.log(`- ${leader.role}: ${leader.email}`);
  console.log(`Password default semua akun: ${defaultPassword}`);
  console.log("Data demo berhasil disiapkan: 3 departemen, 3 grup absensi, 6 pegawai aktif, 6 kartu RFID aktif.");
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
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

type ColumnInfo = {
  column_name: string;
};

async function main() {
  const now = new Date();

  const employeeWithLegacyGroupCount = await prisma.employee.count();

  const existingMappedResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS count
    FROM "Employee" e
    JOIN "EmployeeAttendanceGroup" eag
      ON eag."employeeId" = e."id"
      AND eag."attendanceGroupId" = e."attendanceGroupId"
    WHERE e."attendanceGroupId" IS NOT NULL
  `;

  const existingMappedCount = Number(existingMappedResult[0]?.count ?? 0);

  const columns = await prisma.$queryRaw<ColumnInfo[]>`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'EmployeeAttendanceGroup'
  `;

  const availableColumns = new Set(columns.map((column) => column.column_name));

  const targetColumns = ["employeeId", "attendanceGroupId"];
  const selectColumns = ['e."id"', 'e."attendanceGroupId"'];

  if (availableColumns.has("isActive")) {
    targetColumns.push("isActive");
    selectColumns.push("TRUE");
  }

  if (availableColumns.has("effectiveStartDate")) {
    targetColumns.push("effectiveStartDate");
    selectColumns.push("CURRENT_TIMESTAMP");
  }

  if (availableColumns.has("createdAt")) {
    targetColumns.push("createdAt");
    selectColumns.push("CURRENT_TIMESTAMP");
  }

  if (availableColumns.has("updatedAt")) {
    targetColumns.push("updatedAt");
    selectColumns.push("CURRENT_TIMESTAMP");
  }

  const insertSql = `
    INSERT INTO "EmployeeAttendanceGroup" (${targetColumns.map((column) => `"${column}"`).join(", ")})
    SELECT ${selectColumns.join(", ")}
    FROM "Employee" e
    WHERE e."attendanceGroupId" IS NOT NULL
    ON CONFLICT ("employeeId", "attendanceGroupId") DO NOTHING
  `;

  const createdCount = await prisma.$executeRawUnsafe(insertSql);
  const skippedAsExistingCount = Math.max(0, employeeWithLegacyGroupCount - createdCount);

  const finalMappedResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
    SELECT COUNT(*)::bigint AS count
    FROM "Employee" e
    JOIN "EmployeeAttendanceGroup" eag
      ON eag."employeeId" = e."id"
      AND eag."attendanceGroupId" = e."attendanceGroupId"
    WHERE e."attendanceGroupId" IS NOT NULL
  `;

  const finalMappedCount = Number(finalMappedResult[0]?.count ?? 0);

  console.info("\n=== Summary Migrasi EmployeeAttendanceGroup ===");
  console.info(`Waktu migrasi              : ${now.toISOString()}`);
  console.info(`Employee dengan legacy group: ${employeeWithLegacyGroupCount}`);
  console.info(`Sudah termapping sebelumnya : ${existingMappedCount}`);
  console.info(`Data baru dibuat            : ${createdCount}`);
  console.info(`Dilewati (sudah ada)        : ${skippedAsExistingCount}`);
  console.info(`Total termapping akhir      : ${finalMappedCount}`);
  console.info("===============================================\n");
}

main()
  .catch((error) => {
    console.error("Gagal menjalankan migrasi EmployeeAttendanceGroup:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

import type { Prisma } from "@prisma/client";

import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const defaultPassword = "123456";

type DbClient = typeof prisma | Prisma.TransactionClient;

async function availableUsername(db: DbClient, preferred: string, currentUserId?: string) {
  const base = preferred.trim() || "student";
  for (let index = 0; index < 200; index += 1) {
    const username = index === 0 ? base : `${base}-${index + 1}`;
    const existing = await db.user.findUnique({ where: { username }, select: { id: true } });
    if (!existing || existing.id === currentUserId) return username;
  }
  return `${base}-${Date.now()}`;
}

export async function ensureStudentAccount(
  student: { id: string; name: string },
  options: { db?: DbClient; resetPassword?: boolean } = {},
) {
  const db = options.db ?? prisma;
  const link = await db.parentStudent.findFirst({
    where: { studentId: student.id, parent: { role: "PARENT" } },
    include: { parent: true },
    orderBy: { createdAt: "desc" },
  });
  const username = await availableUsername(db, student.name, link?.parentId);

  if (link) {
    const passwordHash = options.resetPassword ? await hashPassword(defaultPassword) : undefined;
    await db.user.update({
      where: { id: link.parentId },
      data: {
        username,
        name: student.name,
        isActive: true,
        ...(passwordHash ? { passwordHash } : {}),
      },
    });
    return { userId: link.parentId, username, created: false };
  }

  const user = await db.user.create({
    data: {
      username,
      name: student.name,
      role: "PARENT",
      isActive: true,
      passwordHash: await hashPassword(defaultPassword),
    },
  });
  await db.parentStudent.create({ data: { parentId: user.id, studentId: student.id } });
  return { userId: user.id, username, created: true };
}

export async function ensureAllStudentAccounts() {
  const students = await prisma.student.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true } });
  let created = 0;
  let updated = 0;
  const accounts: Array<{ studentId: string; studentName: string; username: string; created: boolean }> = [];

  for (const student of students) {
    const result = await ensureStudentAccount(student);
    if (result.created) created += 1;
    else updated += 1;
    accounts.push({ studentId: student.id, studentName: student.name, username: result.username, created: result.created });
  }

  return { total: students.length, created, updated, accounts };
}


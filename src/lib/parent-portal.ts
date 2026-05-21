import { ATTENDANCE_LABELS } from "@/lib/attendance";
import { formatDate, formatTime } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export async function getParentStudents(parentId: string) {
  return prisma.parentStudent.findMany({
    where: { parentId },
    include: { student: true },
    orderBy: { createdAt: "asc" },
  });
}

export async function getParentStudent(parentId: string, studentId: string) {
  return prisma.parentStudent.findFirst({
    where: { parentId, studentId },
    include: { student: true },
  });
}

export async function getStudentPortalSummary(studentId: string) {
  const [packages, ledgers, upcomingLessons, recentRecords] = await Promise.all([
    prisma.lessonPackage.findMany({ where: { studentId }, include: { class: true }, orderBy: { createdAt: "desc" } }),
    prisma.lessonConsumptionLedger.findMany({
      where: { studentId },
      include: { lessonSession: { include: { class: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.lessonSession.findMany({
      where: {
        lessonDate: { gte: new Date(new Date().toISOString().slice(0, 10)) },
        status: { not: "CANCELLED" },
        class: { students: { some: { studentId, leftAt: null } } },
      },
      include: { class: true, teacher: true, classroom: true, lesson: true },
      orderBy: [{ lessonDate: "asc" }, { startTime: "asc" }],
      take: 8,
    }),
    prisma.attendanceRecord.findMany({
      where: { studentId },
      include: {
        lessonSession: {
          include: {
            class: true,
            teacher: true,
            classroom: true,
            lesson: true,
            photos: { orderBy: { createdAt: "asc" } },
          },
        },
      },
      orderBy: { lessonSession: { lessonDate: "desc" } },
      take: 20,
    }),
  ]);

  return {
    packages,
    ledgers,
    upcomingLessons,
    recentRecords,
    totalPurchased: packages.reduce((sum, item) => sum + item.purchasedLessons + item.giftedLessons, 0),
    totalRemaining: packages.reduce((sum, item) => sum + item.remainingLessons, 0),
    totalConsumed: ledgers.filter((item) => ["CONSUME", "OPENING_CONSUME", "UNALLOCATED_CONSUME"].includes(item.type)).reduce((sum, item) => sum + item.quantity, 0),
  };
}

export function parentAttendanceLabel(status: keyof typeof ATTENDANCE_LABELS) {
  return ATTENDANCE_LABELS[status];
}

export function lessonTimeText(lesson: { lessonDate: Date; startTime: Date; endTime: Date }) {
  return `${formatDate(lesson.lessonDate)} ${formatTime(lesson.startTime)}-${formatTime(lesson.endTime)}`;
}

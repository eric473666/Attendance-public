import { requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { syncLessonPlanForClass } from "@/lib/lessons";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  await requireAdmin();
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const groupIds = String(form.get("groupIds") ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const weekdays = form.getAll("weekdays").map((value) => Number(value)).filter((value) => value >= 1 && value <= 7);
  const selectedWeekdays = weekdays.length > 0 ? [...new Set(weekdays)].sort((a, b) => a - b) : [Number(form.get("weekday") ?? 1)];
  const commonStartTime = String(form.get("startTime") ?? "14:00");
  const commonEndTime = String(form.get("endTime") ?? "15:30");
  const baseData = {
    classId: String(form.get("classId") ?? ""),
    teacherId: String(form.get("teacherId") ?? ""),
    classroomId: String(form.get("classroomId") ?? "") || null,
    startDate: form.get("startDate") ? new Date(String(form.get("startDate"))) : null,
    endDate: form.get("endDate") ? new Date(String(form.get("endDate"))) : null,
    note: String(form.get("note") ?? "") || null,
    isActive: String(form.get("isActive") ?? "true") === "true",
  };
  const rows = selectedWeekdays.map((weekday) => {
    const startTime = String(form.get(`startTime_${weekday}`) || commonStartTime);
    const endTime = String(form.get(`endTime_${weekday}`) || commonEndTime);
    return { ...baseData, weekday, startTime, endTime };
  });
  if (!baseData.classId || !baseData.teacherId || rows.length === 0) return redirectTo("/admin/schedules?error=required");
  if (rows.some((row) => row.weekday < 1 || row.weekday > 7)) return redirectTo("/admin/schedules?error=weekday");
  if (rows.some((row) => row.startTime >= row.endTime)) return redirectTo("/admin/schedules?error=time");
  const [klass, teacher] = await Promise.all([
    prisma.teachingClass.findFirst({ where: { id: baseData.classId, status: "ACTIVE", isActive: true } }),
    prisma.teacher.findFirst({ where: { id: baseData.teacherId, status: "ACTIVE", isActive: true } }),
  ]);
  if (!klass || !teacher) return redirectTo("/admin/schedules?error=inactive");
  if (id || groupIds.length > 0) {
    const ids = groupIds.length > 0 ? groupIds : [id];
    const existing = await prisma.courseSchedule.findMany({ where: { id: { in: ids } } });
    const affectedClassIds = new Set([baseData.classId, ...existing.map((schedule) => schedule.classId)]);
    await prisma.$transaction(async (tx) => {
      const usedIds = new Set<string>();
      for (const row of rows) {
        const current = existing.find((schedule) => schedule.weekday === row.weekday);
        if (current) {
          usedIds.add(current.id);
          await tx.courseSchedule.update({ where: { id: current.id }, data: row });
        } else {
          await tx.courseSchedule.create({ data: row });
        }
      }
      const removedIds = existing.filter((schedule) => !usedIds.has(schedule.id)).map((schedule) => schedule.id);
      if (removedIds.length > 0) {
        await tx.lessonSession.updateMany({ where: { scheduleId: { in: removedIds } }, data: { scheduleId: null } });
        await tx.courseSchedule.deleteMany({ where: { id: { in: removedIds } } });
      }
    });
    for (const classId of affectedClassIds) {
      await syncLessonPlanForClass(classId);
    }
  } else {
    await prisma.courseSchedule.createMany({ data: rows });
    await syncLessonPlanForClass(baseData.classId);
  }
  return redirectTo("/admin/schedules");
}

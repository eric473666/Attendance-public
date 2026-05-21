import { requireAdmin } from "@/lib/auth";
import { buildClassName, CLASS_GRADE_OPTIONS, CLASS_SUBJECT_OPTIONS } from "@/lib/class-options";
import { redirectTo } from "@/lib/http";
import { syncLessonPlanForClass } from "@/lib/lessons";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  await requireAdmin();
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const studentIds = form.getAll("studentIds").map(String);
  const gradeTag = String(form.get("gradeTag") ?? "");
  const subjectTag = String(form.get("subjectTag") ?? "");
  if (!CLASS_GRADE_OPTIONS.includes(gradeTag as (typeof CLASS_GRADE_OPTIONS)[number])) {
    return redirectTo("/admin/classes?error=grade");
  }
  if (!CLASS_SUBJECT_OPTIONS.includes(subjectTag as (typeof CLASS_SUBJECT_OPTIONS)[number])) {
    return redirectTo("/admin/classes?error=subject");
  }
  const data = {
    name: buildClassName(gradeTag, subjectTag),
    gradeTag,
    subjectTag,
    totalLessons: subjectTag === "托管" ? null : Number(form.get("totalLessons") ?? 0) > 0 ? Number(form.get("totalLessons")) : null,
    teacherId: String(form.get("teacherId") ?? "") || null,
    note: String(form.get("note") ?? "") || null,
  };
  if (data.teacherId) {
    const teacher = await prisma.teacher.findFirst({ where: { id: data.teacherId, status: "ACTIVE", isActive: true } });
    if (!teacher) return redirectTo("/admin/classes?error=teacher");
  }
  const activeStudentCount = await prisma.student.count({ where: { id: { in: studentIds }, status: "ACTIVE" } });
  if (activeStudentCount !== new Set(studentIds).size) return redirectTo("/admin/classes?error=students");
  const item = id ? await prisma.teachingClass.update({ where: { id }, data }) : await prisma.teachingClass.create({ data });
  for (const studentId of studentIds) {
    await prisma.classStudent.upsert({
      where: { classId_studentId: { classId: item.id, studentId } },
      update: { leftAt: null },
      create: { classId: item.id, studentId },
    });
  }
  await prisma.classStudent.updateMany({
    where: { classId: item.id, studentId: { notIn: studentIds } },
    data: { leftAt: new Date() },
  });
  await syncLessonPlanForClass(item.id);
  return redirectTo("/admin/classes");
}

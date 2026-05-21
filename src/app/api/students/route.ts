import { hashPassword, requireAdmin } from "@/lib/auth";
import { CLASS_GRADE_OPTIONS, CLASS_SUBJECT_OPTIONS, STUDENT_AGE_OPTIONS } from "@/lib/class-options";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { ensureStudentAccount } from "@/lib/student-accounts";

export async function POST(request: Request) {
  await requireAdmin();
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const age = Number(form.get("age") ?? 0);
  const grade = String(form.get("grade") ?? "");
  const accountPassword = String(form.get("accountPassword") ?? "").trim();
  const subjectTags = form.getAll("subjectTags").map(String).filter((subject) => CLASS_SUBJECT_OPTIONS.includes(subject as (typeof CLASS_SUBJECT_OPTIONS)[number]));
  if (!STUDENT_AGE_OPTIONS.includes(age)) {
    return redirectTo("/admin/students?error=age");
  }
  if (!CLASS_GRADE_OPTIONS.includes(grade as (typeof CLASS_GRADE_OPTIONS)[number])) {
    return redirectTo("/admin/students?error=grade");
  }
  const data = {
    name: String(form.get("name") ?? "").trim(),
    age,
    grade,
    subjectTags,
    parentPhone: String(form.get("parentPhone") ?? "") || null,
    note: String(form.get("note") ?? "") || null,
  };
  if (!data.name) return redirectTo("/admin/students?error=name");
  const student = id ? await prisma.student.update({ where: { id }, data }) : await prisma.student.create({ data });
  const account = await ensureStudentAccount({ id: student.id, name: student.name });
  if (accountPassword) {
    await prisma.user.update({ where: { id: account.userId }, data: { passwordHash: await hashPassword(accountPassword) } });
  }
  return redirectTo("/admin/students");
}

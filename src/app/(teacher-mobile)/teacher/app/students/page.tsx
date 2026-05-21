import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { MobileEmptyState } from "@/components/mobile-teacher/MobileEmptyState";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { requireTeacher } from "@/lib/auth";
import { CLASS_GRADE_OPTIONS } from "@/lib/class-options";
import { prisma } from "@/lib/prisma";

function uniqueStudents<T extends { id: string }>(students: T[]) {
  return Array.from(new Map(students.map((student) => [student.id, student])).values());
}

export default async function TeacherAppStudentsPage({ searchParams }: { searchParams: { grade?: string; classId?: string; student?: string; q?: string } }) {
  const user = await requireTeacher();
  if (!user.teacherId) return null;
  const grade = searchParams.grade ?? "";
  const classId = searchParams.classId ?? "";
  const studentId = searchParams.student ?? "";
  const q = searchParams.q?.trim() ?? "";
  const classes = await prisma.teachingClass.findMany({
    where: {
      teacherId: user.teacherId,
      status: "ACTIVE",
      isActive: true,
      ...(grade ? { gradeTag: grade } : {}),
    },
    include: {
      students: { where: { leftAt: null, student: { status: "ACTIVE" } }, include: { student: true } },
    },
    orderBy: [{ gradeTag: "asc" }, { subjectTag: "asc" }, { name: "asc" }],
  });
  const studentOptions = uniqueStudents(
    classes
      .filter((klass) => !classId || klass.id === classId)
      .flatMap((klass) => klass.students.map((link) => link.student)),
  ).sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  const links = await prisma.classStudent.findMany({
    where: {
      leftAt: null,
      class: {
        teacherId: user.teacherId,
        status: "ACTIVE",
        isActive: true,
        ...(classId ? { id: classId } : {}),
      },
      student: {
        status: "ACTIVE",
        ...(grade ? { grade } : {}),
        ...(studentId ? { id: studentId } : {}),
        ...(q ? { name: { contains: q } } : {}),
      },
    },
    include: {
      class: true,
      student: true,
    },
    orderBy: [{ student: { grade: "asc" } }, { student: { name: "asc" } }],
  });
  const students = uniqueStudents(links.map((link) => link.student));
  const classNamesByStudent = new Map<string, string[]>();
  for (const link of links) {
    const existing = classNamesByStudent.get(link.studentId) ?? [];
    existing.push(link.class.name);
    classNamesByStudent.set(link.studentId, existing);
  }

  return (
    <>
      <MobilePageHeader title="我的学生" eyebrow="只读学生信息" backHref="/teacher/app/me" />

      <form className="mobile-filter-card mobile-student-filter" action="/teacher/app/students">
        <label>
          <span>年级</span>
          <select name="grade" defaultValue={grade}>
            <option value="">全部年级</option>
            {CLASS_GRADE_OPTIONS.map((item) => (
              <option value={item} key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          <span>班级/课程</span>
          <select name="classId" defaultValue={classId}>
            <option value="">全部课程</option>
            {classes.map((klass) => (
              <option value={klass.id} key={klass.id}>{klass.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span>学生</span>
          <select name="student" defaultValue={studentId}>
            <option value="">全部学生</option>
            {studentOptions.map((student) => (
              <option value={student.id} key={student.id}>{student.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span>姓名</span>
          <input name="q" defaultValue={q} placeholder="搜索学生姓名" />
        </label>
        <button type="submit">筛选</button>
      </form>

      <section className="mobile-student-card-list">
        {students.map((student) => (
          <Link className="mobile-readonly-card" href={`/teacher/app/students/${student.id}`} key={student.id}>
            <div className="mobile-readonly-card-head">
              <div>
                <span>{student.grade ?? "未设置年级"}</span>
                <h2>{student.name}</h2>
              </div>
              <ChevronRight size={20} />
            </div>
            <div className="mobile-readonly-grid">
              <div><span>剩余课时</span><strong>未配置</strong></div>
              <div><span>家长电话</span><strong>{student.parentPhone ?? "-"}</strong></div>
            </div>
            <p>{(classNamesByStudent.get(student.id) ?? []).join("、") || "暂无班级"}</p>
          </Link>
        ))}
      </section>

      {students.length === 0 ? <MobileEmptyState title="暂无学生" description="当前筛选条件下没有你班级中的学生。" /> : null}
    </>
  );
}

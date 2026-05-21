import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { MobileEmptyState } from "@/components/mobile-teacher/MobileEmptyState";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { requireTeacher } from "@/lib/auth";
import { CLASS_GRADE_OPTIONS } from "@/lib/class-options";
import { prisma } from "@/lib/prisma";

export default async function TeacherAppClassesPage({ searchParams }: { searchParams: { grade?: string } }) {
  const user = await requireTeacher();
  if (!user.teacherId) return null;
  const grade = searchParams.grade ?? "";
  const classes = await prisma.teachingClass.findMany({
    where: {
      teacherId: user.teacherId,
      status: "ACTIVE",
      isActive: true,
      ...(grade ? { gradeTag: grade } : {}),
    },
    include: {
      students: { where: { leftAt: null, student: { status: "ACTIVE" } }, include: { student: true } },
      schedules: { where: { isActive: true } },
    },
    orderBy: [{ gradeTag: "asc" }, { subjectTag: "asc" }, { name: "asc" }],
  });

  return (
    <>
      <MobilePageHeader title="我的班级" eyebrow="只读学生管理" backHref="/teacher/app/me" />

      <form className="mobile-filter-card compact" action="/teacher/app/classes">
        <label>
          <span>年级</span>
          <select name="grade" defaultValue={grade}>
            <option value="">全部年级</option>
            {CLASS_GRADE_OPTIONS.map((item) => (
              <option value={item} key={item}>{item}</option>
            ))}
          </select>
        </label>
        <button type="submit">筛选</button>
      </form>

      <section className="mobile-student-card-list">
        {classes.map((klass) => (
          <article className="mobile-readonly-card" key={klass.id}>
            <div>
              <span>{klass.gradeTag ?? "未设置年级"} · {klass.subjectTag ?? "未设置学科"}</span>
              <h2>{klass.name}</h2>
            </div>
            <div className="mobile-readonly-grid">
              <div><span>学生</span><strong>{klass.students.length} 人</strong></div>
              <div><span>周排课</span><strong>{klass.schedules.length} 节</strong></div>
            </div>
            <Link href={`/teacher/app/students?grade=${encodeURIComponent(klass.gradeTag ?? "")}`}>
              查看学生
              <ChevronRight size={18} />
            </Link>
          </article>
        ))}
      </section>

      {classes.length === 0 ? <MobileEmptyState title="暂无班级" description="当前筛选条件下没有你负责的班级。" /> : null}
    </>
  );
}

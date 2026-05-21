import Link from "next/link";
import { redirect } from "next/navigation";

import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { countStatuses } from "@/lib/attendance";
import { requireTeacher } from "@/lib/auth";
import { currentMonthValue, getMonthRange } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export default async function TeacherAppStudentDetailPage({ params }: { params: { id: string } }) {
  const user = await requireTeacher();
  if (!user.teacherId) return null;
  const student = await prisma.student.findFirst({
    where: {
      id: params.id,
      status: "ACTIVE",
      classLinks: {
        some: {
          leftAt: null,
          class: {
            teacherId: user.teacherId,
            status: "ACTIVE",
            isActive: true,
          },
        },
      },
    },
    include: {
      classLinks: {
        where: {
          leftAt: null,
          class: {
            teacherId: user.teacherId,
            status: "ACTIVE",
            isActive: true,
          },
        },
        include: { class: true },
      },
    },
  });
  if (!student) redirect("/teacher/app/students");

  const month = currentMonthValue();
  const { start, end } = getMonthRange(month);
  const records = await prisma.attendanceRecord.findMany({
    where: {
      studentId: student.id,
      lessonSession: {
        teacherId: user.teacherId,
        lessonDate: { gte: start, lt: end },
        status: { not: "CANCELLED" },
      },
    },
    include: {
      lessonSession: {
        include: {
          class: true,
        },
      },
    },
  });
  const counts = countStatuses(records);
  const consumedLessons = records.reduce((sum, record) => sum + record.consumedLessons, 0);
  const classes = student.classLinks.map((link) => link.class);
  const statsByClass = classes.map((klass) => {
    const classRecords = records.filter((record) => record.lessonSession.classId === klass.id);
    const classCounts = countStatuses(classRecords);
    return {
      class: klass,
      attended: classCounts.PRESENT + classCounts.LATE,
      leave: classCounts.LEAVE,
      absent: classCounts.ABSENT,
      consumed: classRecords.reduce((sum, record) => sum + record.consumedLessons, 0),
    };
  });

  return (
    <>
      <MobilePageHeader title={student.name} eyebrow={`${month} 学生详情`} backHref="/teacher/app/students" />

      <section className="mobile-profile-hero compact">
        <div className="mobile-avatar">{student.name.slice(0, 1)}</div>
        <h2>{student.name}</h2>
        <span>{student.grade ?? "未设置年级"} · {student.parentPhone ?? "未留家长电话"}</span>
      </section>

      <section className="mobile-info-list">
        <div>
          <span>年龄</span>
          <strong>{student.age ? `${student.age} 岁` : "-"}</strong>
        </div>
        <div>
          <span>所在班级</span>
          <strong>{classes.map((klass) => klass.name).join("、") || "-"}</strong>
        </div>
        <div>
          <span>备注</span>
          <strong>{student.note ?? "无备注"}</strong>
        </div>
      </section>

      <section className="mobile-month-summary-card">
        <div className="mobile-section-head">
          <div>
            <span>{month}</span>
            <h2>本月统计</h2>
          </div>
        </div>
        <div className="mobile-profile-stat-grid">
          <div><span>已上</span><strong>{counts.PRESENT + counts.LATE}</strong></div>
          <div><span>请假</span><strong>{counts.LEAVE}</strong></div>
          <div><span>逃课</span><strong>{counts.ABSENT}</strong></div>
          <div><span>消耗课时</span><strong>{consumedLessons}</strong></div>
        </div>
      </section>

      <section className="mobile-student-card-list">
        {statsByClass.map((item) => (
          <article className="mobile-readonly-card" key={item.class.id}>
            <div>
              <span>{item.class.gradeTag ?? "未设置年级"} · {item.class.subjectTag ?? "未设置学科"}</span>
              <h2>{item.class.name}</h2>
            </div>
            <div className="mobile-readonly-grid">
              <div><span>已上</span><strong>{item.attended}</strong></div>
              <div><span>请假</span><strong>{item.leave}</strong></div>
              <div><span>逃课</span><strong>{item.absent}</strong></div>
              <div><span>消耗课时</span><strong>{item.consumed}</strong></div>
              <div><span>剩余课时</span><strong>未配置</strong></div>
            </div>
          </article>
        ))}
      </section>

      <div className="mobile-bottom-action-spacer" />
      <div className="mobile-bottom-action">
        <Link href={`/teacher/app/today?student=${encodeURIComponent(student.id)}`}>查看该学生本周考勤</Link>
      </div>
    </>
  );
}

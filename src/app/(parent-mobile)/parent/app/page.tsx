import Link from "next/link";
import { CalendarDays, ChevronRight } from "lucide-react";

import { MobileEmptyState } from "@/components/mobile-teacher/MobileEmptyState";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { requireParent } from "@/lib/auth";
import { getParentStudents, getStudentPortalSummary, lessonTimeText } from "@/lib/parent-portal";

export default async function ParentHomePage() {
  const user = await requireParent();
  const links = await getParentStudents(user.id);
  const summaries = await Promise.all(
    links.map(async (link) => ({
      link,
      summary: await getStudentPortalSummary(link.studentId),
    })),
  );

  const totalRemaining = summaries.reduce((sum, item) => sum + item.summary.totalRemaining, 0);
  const nextLesson = summaries.flatMap((item) => item.summary.upcomingLessons.map((lesson) => ({ lesson, student: item.link.student }))).sort((a, b) => a.lesson.startTime.getTime() - b.lesson.startTime.getTime())[0];

  return (
    <>
      <MobilePageHeader eyebrow="今日概览" title={`${user.name}，您好`} />

      <section className="mobile-hero-panel compact parent-hero-panel">
        <div>
          <span>孩子</span>
          <strong>{links.length}</strong>
        </div>
        <div>
          <span>剩余课时</span>
          <strong>{totalRemaining}</strong>
        </div>
        <div>
          <span>近期课程</span>
          <strong>{summaries.reduce((sum, item) => sum + item.summary.upcomingLessons.length, 0)}</strong>
        </div>
      </section>

      {nextLesson ? (
        <section className="mobile-section">
          <div className="mobile-section-head">
            <div>
              <span>下一节课</span>
              <h2>{nextLesson.student.name}</h2>
            </div>
            <CalendarDays size={20} strokeWidth={2.3} />
          </div>
          <article className="parent-lesson-card">
            <strong>{nextLesson.lesson.class.name}</strong>
            <span>{lessonTimeText(nextLesson.lesson)}</span>
            <small>{nextLesson.lesson.teacher.name} · {nextLesson.lesson.classroom?.name ?? "未设置教室"}</small>
          </article>
        </section>
      ) : null}

      <section className="mobile-section">
        <div className="mobile-section-head">
          <div>
            <span>学生</span>
            <h2>我的孩子</h2>
          </div>
        </div>
        <div className="parent-student-list">
          {summaries.map(({ link, summary }) => (
            <Link className="parent-student-card" href={`/parent/app/students/${link.studentId}`} key={link.id}>
              <div>
                <strong>{link.student.name}</strong>
                <span>{link.student.grade ?? "未设置年级"}</span>
              </div>
              <div>
                <span>剩余</span>
                <strong>{summary.totalRemaining}</strong>
              </div>
              <ChevronRight size={18} />
            </Link>
          ))}
        </div>
        {links.length === 0 ? <MobileEmptyState title="暂无绑定学生" description="请联系机构管理员绑定孩子信息。" /> : null}
      </section>
    </>
  );
}

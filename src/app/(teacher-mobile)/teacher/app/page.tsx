import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3 } from "lucide-react";

import { MobileEmptyState } from "@/components/mobile-teacher/MobileEmptyState";
import { MobileLessonCard } from "@/components/mobile-teacher/MobileLessonCard";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { requireTeacher } from "@/lib/auth";
import { getDbDateOnly } from "@/lib/date";
import { getTodayLessonsForTeacher, lessonListInclude, syncLessonSessionsForDates } from "@/lib/lessons";
import { prisma } from "@/lib/prisma";

export default async function TeacherAppHomePage() {
  const user = await requireTeacher();
  const teacherId = user.teacherId;
  if (!teacherId) return null;
  const lessons = await getTodayLessonsForTeacher(teacherId);
  const pendingLessons = lessons.filter((lesson) => lesson.status === "PENDING");
  const submittedLessons = lessons.filter((lesson) => lesson.status === "SUBMITTED");
  const todayPendingLesson = pendingLessons[0] ?? null;
  const tomorrow = getDbDateOnly();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const futureDates = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(tomorrow);
    date.setUTCDate(tomorrow.getUTCDate() + index);
    return date;
  });
  await syncLessonSessionsForDates(futureDates);
  const futureEnd = new Date(tomorrow);
  futureEnd.setUTCDate(tomorrow.getUTCDate() + futureDates.length);
  const nextFutureLesson = await prisma.lessonSession.findFirst({
    where: {
      teacherId,
      lessonDate: { gte: tomorrow, lt: futureEnd },
      status: { not: "CANCELLED" },
    },
    include: lessonListInclude,
    orderBy: [{ lessonDate: "asc" }, { startTime: "asc" }],
  });
  const changeTargetLesson = todayPendingLesson ?? nextFutureLesson ?? lessons.find((lesson) => lesson.status !== "CANCELLED") ?? null;
  const changeHref = changeTargetLesson ? `/teacher/app/lessons/${changeTargetLesson.id}/attendance?mode=change&back=${encodeURIComponent("/teacher/app")}` : "/teacher/app/today";

  return (
    <>
      <MobilePageHeader eyebrow="今日工作台" title={`${user.name}，今天好`} />

      <section className="mobile-hero-panel">
        <div>
          <span>今日课程</span>
          <strong>{lessons.length}</strong>
        </div>
        <div>
          <span>待点名</span>
          <strong>{pendingLessons.length}</strong>
        </div>
        <div>
          <span>已提交</span>
          <strong>{submittedLessons.length}</strong>
        </div>
      </section>

      {todayPendingLesson ? (
        <section className="mobile-section">
          <div className="mobile-section-head">
            <div>
              <span>下一步</span>
              <h2>完成今天最近一节待点名</h2>
            </div>
            <Clock3 size={20} strokeWidth={2.3} />
          </div>
          <MobileLessonCard lesson={todayPendingLesson} compact attendanceBackHref="/teacher/app" />
        </section>
      ) : (
        <MobileEmptyState title="今天暂无待点名课程" description="已提交的课程可在考勤记录中查看。" />
      )}

      {nextFutureLesson ? (
        <section className="mobile-section">
          <div className="mobile-section-head">
            <div>
              <span>后续课程</span>
              <h2>下一次课程点名</h2>
            </div>
            <CalendarDays size={20} strokeWidth={2.3} />
          </div>
          <MobileLessonCard lesson={nextFutureLesson} compact attendanceBackHref="/teacher/app" />
        </section>
      ) : null}

      <section className="mobile-section">
        <div className="mobile-section-head">
          <div>
            <span>快捷入口</span>
            <h2>常用操作</h2>
          </div>
        </div>
        <div className="mobile-quick-grid">
          <Link href="/teacher/app/today">
            <CalendarDays size={22} strokeWidth={2.4} />
            <span>本周课程</span>
            <ArrowRight size={18} />
          </Link>
          <Link href="/teacher/app/records">
            <Clock3 size={22} strokeWidth={2.4} />
            <span>考勤记录</span>
            <ArrowRight size={18} />
          </Link>
          <Link href={changeHref}>
            <CalendarDays size={22} strokeWidth={2.4} />
            <span>临时加课/调课</span>
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}

import Link from "next/link";

import { MobileEmptyState } from "@/components/mobile-teacher/MobileEmptyState";
import { MobileLessonCard } from "@/components/mobile-teacher/MobileLessonCard";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { requireTeacher } from "@/lib/auth";
import { currentWeekValue, formatDate, getDbDateOnly, getWeekRangeFromValue } from "@/lib/date";
import { lessonListInclude } from "@/lib/lessons";
import { prisma } from "@/lib/prisma";

const statusOptions = [
  { label: "所有状态", value: "ALL" },
  { label: "已提交", value: "SUBMITTED" },
  { label: "未提交", value: "PENDING" },
];

function filterLessons<T extends { status: string }>(lessons: T[], status: string) {
  if (status === "SUBMITTED") return lessons.filter((lesson) => lesson.status === "SUBMITTED");
  if (status === "PENDING") return lessons.filter((lesson) => lesson.status === "PENDING");
  return lessons;
}

function makeQuery(week: string, status: string) {
  return `/teacher/app/records?week=${encodeURIComponent(week)}&status=${encodeURIComponent(status)}`;
}

export default async function TeacherAppRecordsPage({ searchParams }: { searchParams: { week?: string; status?: string } }) {
  const user = await requireTeacher();
  const teacherId = user.teacherId;
  if (!teacherId) return null;

  const week = searchParams.week ?? currentWeekValue();
  const status = searchParams.status === "SUBMITTED" || searchParams.status === "PENDING" ? searchParams.status : "ALL";
  const { start, end } = getWeekRangeFromValue(week);
  const lessons = await prisma.lessonSession.findMany({
    where: {
      teacherId,
      lessonDate: { gte: start, lt: end },
      status: { not: "CANCELLED" },
    },
    include: lessonListInclude,
    orderBy: [{ lessonDate: "desc" }, { startTime: "desc" }],
  });

  const visibleLessons = filterLessons(lessons, status);
  const todayTime = getDbDateOnly().getTime();
  const todayLessons = visibleLessons.filter((lesson) => lesson.lessonDate.getTime() === todayTime);
  const submittedLessons = visibleLessons.filter((lesson) => lesson.lessonDate.getTime() !== todayTime && lesson.status === "SUBMITTED");
  const pendingLessons = visibleLessons.filter((lesson) => lesson.lessonDate.getTime() !== todayTime && lesson.status === "PENDING");
  const rangeText = `${formatDate(start)} - ${formatDate(new Date(end.getTime() - 86400000))}`;
  const showToday = status === "ALL" || todayLessons.length > 0;
  const showSubmitted = status === "ALL" || status === "SUBMITTED";
  const showPending = status === "ALL" || status === "PENDING";

  return (
    <>
      <MobilePageHeader eyebrow={rangeText} title="考勤记录" />

      <form className="mobile-record-filter compact" action="/teacher/app/records">
        <label className="mobile-week-picker compact">
          <span>周</span>
          <input type="week" name="week" defaultValue={week} aria-label="选择周" />
        </label>
        <input type="hidden" name="status" value={status} />
        <button type="submit">筛选</button>
      </form>

      <nav className="mobile-status-filter" aria-label="考勤状态筛选">
        {statusOptions.map((option) => (
          <Link className={status === option.value ? "active" : ""} href={makeQuery(week, option.value)} key={option.value}>
            {option.label}
          </Link>
        ))}
      </nav>

      {showToday ? (
        <section className="mobile-record-group">
          <div className="mobile-record-group-head">
            <span>今日</span>
            <strong>{todayLessons.length} 节</strong>
          </div>
          {todayLessons.map((lesson) => (
            <MobileLessonCard lesson={lesson} key={lesson.id} />
          ))}
          {todayLessons.length === 0 ? <MobileEmptyState title="今日暂无记录" /> : null}
        </section>
      ) : null}

      {showSubmitted ? (
        <section className="mobile-record-group">
          <div className="mobile-record-group-head">
            <span>已提交</span>
            <strong>{submittedLessons.length} 节</strong>
          </div>
          {submittedLessons.map((lesson) => (
            <MobileLessonCard lesson={lesson} key={lesson.id} />
          ))}
          {submittedLessons.length === 0 ? <MobileEmptyState title="暂无已提交记录" /> : null}
        </section>
      ) : null}

      {showPending ? (
        <section className="mobile-record-group">
          <div className="mobile-record-group-head">
            <span>未提交</span>
            <strong>{pendingLessons.length} 节</strong>
          </div>
          {pendingLessons.map((lesson) => (
            <MobileLessonCard lesson={lesson} key={lesson.id} />
          ))}
          {pendingLessons.length === 0 ? <MobileEmptyState title="暂无未提交记录" /> : null}
        </section>
      ) : null}
    </>
  );
}

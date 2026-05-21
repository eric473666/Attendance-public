import Link from "next/link";

import { MobileEmptyState } from "@/components/mobile-teacher/MobileEmptyState";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { MobileWeekCalendarScroller } from "@/components/mobile-teacher/MobileWeekCalendarScroller";
import { requireTeacher } from "@/lib/auth";
import { CLASS_GRADE_OPTIONS, CLASS_SUBJECT_OPTIONS } from "@/lib/class-options";
import { formatDate, formatTime, getDbDateOnly, getWeekDays, getWeekRange, toWeekday } from "@/lib/date";
import { lessonListInclude, syncLessonSessionsForDates } from "@/lib/lessons";
import { prisma } from "@/lib/prisma";

const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

type StudentWeekStatus = "已上" | "逃课" | "请假" | "未知";

function uniqueById<T extends { id: string }>(items: T[]) {
  return Array.from(new Map(items.map((item) => [item.id, item])).values());
}

function studentLessonStatus(lesson: { lessonDate: Date; status: string; attendanceRecords: Array<{ studentId: string; status: string }> }, studentId: string, todayTime: number): StudentWeekStatus {
  const record = lesson.attendanceRecords.find((item) => item.studentId === studentId);
  if (!record) return lesson.lessonDate.getTime() > todayTime || lesson.status === "PENDING" ? "未知" : "逃课";
  if (record.status === "LEAVE") return "请假";
  if (record.status === "ABSENT") return "逃课";
  return "已上";
}

export default async function TeacherAppTodayPage({
  searchParams,
}: {
  searchParams: { grade?: string; subject?: string; student?: string };
}) {
  const user = await requireTeacher();
  const teacherId = user.teacherId;
  if (!teacherId) return null;
  const grade = searchParams.grade ?? "";
  const subject = searchParams.subject ?? "";
  const studentId = searchParams.student ?? "";

  const weekDays = getWeekDays();
  const week = getWeekRange();
  await syncLessonSessionsForDates(weekDays);
  const teacherClasses = await prisma.teachingClass.findMany({
    where: {
      teacherId,
      status: "ACTIVE",
      isActive: true,
    },
    include: {
      students: {
        where: { leftAt: null, student: { status: "ACTIVE" } },
        include: { student: true },
        orderBy: { joinedAt: "asc" },
      },
    },
    orderBy: [{ gradeTag: "asc" }, { subjectTag: "asc" }, { name: "asc" }],
  });
  const studentOptions = uniqueById(
    teacherClasses
      .filter((klass) => (!grade || klass.gradeTag === grade) && (!subject || klass.subjectTag === subject))
      .flatMap((klass) => klass.students.map((link) => link.student)),
  ).sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  const selectedStudent = studentOptions.find((student) => student.id === studentId) ?? null;
  const lessons = await prisma.lessonSession.findMany({
    where: {
      teacherId,
      lessonDate: { gte: week.start, lt: week.end },
      status: { not: "CANCELLED" },
      class: {
        ...(grade ? { gradeTag: grade } : {}),
        ...(subject ? { subjectTag: subject } : {}),
        ...(selectedStudent ? { students: { some: { studentId: selectedStudent.id, leftAt: null } } } : {}),
      },
    },
    include: lessonListInclude,
    orderBy: [{ lessonDate: "asc" }, { startTime: "asc" }],
  });

  const todayTime = getDbDateOnly().getTime();
  const pendingCount = lessons.filter((lesson) => lesson.status === "PENDING").length;
  const submittedCount = lessons.filter((lesson) => lesson.status === "SUBMITTED").length;
  const rangeText = `${formatDate(weekDays[0])} - ${formatDate(weekDays[6])}`;
  const hasActiveFilter = Boolean(grade || subject || selectedStudent);

  return (
    <>
      <MobilePageHeader eyebrow={rangeText} title="本周课程" />

      <details className="mobile-filter-disclosure" open={hasActiveFilter}>
        <summary>
          <span className="closed-label">筛选</span>
          <span className="open-label">折叠筛选</span>
        </summary>
        <form className="mobile-filter-card mobile-course-filter" action="/teacher/app/today">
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
            <span>学科</span>
            <select name="subject" defaultValue={subject}>
              <option value="">全部学科</option>
              {CLASS_SUBJECT_OPTIONS.map((item) => (
                <option value={item} key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="wide">
            <span>学生</span>
            <select name="student" defaultValue={selectedStudent?.id ?? ""}>
              <option value="">全部学生</option>
              {studentOptions.map((student) => (
                <option value={student.id} key={student.id}>{student.name}</option>
              ))}
            </select>
          </label>
          <button type="submit">筛选</button>
        </form>
      </details>

      {!hasActiveFilter ? (
        <section className="mobile-hero-panel compact">
          <div>
            <span>本周</span>
            <strong>{lessons.length}</strong>
          </div>
          <div>
            <span>待点名</span>
            <strong>{pendingCount}</strong>
          </div>
          <div>
            <span>已提交</span>
            <strong>{submittedCount}</strong>
          </div>
        </section>
      ) : null}

      <section className="mobile-week-calendar-card">
        <div className="mobile-week-calendar-topline">
          <strong>{selectedStudent ? selectedStudent.name : ""}</strong>
          <div className="mobile-week-calendar-hint">← 左右滑动 →</div>
          {selectedStudent ? <Link href={`/teacher/app/students/${selectedStudent.id}`}>学生详情</Link> : null}
        </div>
        <MobileWeekCalendarScroller>
          <div className="mobile-week-calendar-grid">
            {weekDays.map((day, index) => {
              const dayLessons = lessons.filter((lesson) => toWeekday(lesson.lessonDate) === index + 1);
              const isToday = day.getTime() === todayTime;
              return (
                <div className={`mobile-week-day ${isToday ? "today" : ""}`} data-week-today={isToday ? "true" : undefined} key={day.toISOString()}>
                  <div className="mobile-week-day-head">
                    <strong>{weekdays[index]}</strong>
                    <span>{day.toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" })}</span>
                    <em>{dayLessons.length} 节</em>
                  </div>
                  <div className="mobile-week-day-body">
                    {dayLessons.map((lesson) => (
                      <Link className={lesson.status === "SUBMITTED" ? "submitted" : ""} href={`/teacher/app/lessons/${lesson.id}`} key={lesson.id}>
                        <strong>{formatTime(lesson.startTime)}-{formatTime(lesson.endTime)}</strong>
                        <span>{lesson.class.name}</span>
                        <small>{lesson.classroom?.name ?? "未设置教室"}{selectedStudent ? "" : ` · ${lesson.class.students.length} 人`}</small>
                        {selectedStudent ? (
                          <em className={`mobile-student-week-status status-${studentLessonStatus(lesson, selectedStudent.id, todayTime)}`}>
                            {studentLessonStatus(lesson, selectedStudent.id, todayTime)}
                          </em>
                        ) : null}
                      </Link>
                    ))}
                    {dayLessons.length === 0 ? <span className="mobile-week-empty">暂无课程</span> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </MobileWeekCalendarScroller>
      </section>

      {lessons.length === 0 ? <MobileEmptyState title="本周暂无课程" description="请确认管理端课程表是否已安排。" /> : null}
    </>
  );
}

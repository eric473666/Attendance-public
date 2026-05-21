import Link from "next/link";
import type { LessonStatus } from "@prisma/client";

import { countStatuses } from "@/lib/attendance";
import { BUSINESS_TIME_ZONE, formatDate, formatTime, getDbDateOnly } from "@/lib/date";

type LessonRow = {
  id: string;
  lessonDate: Date;
  startTime: Date;
  endTime: Date;
  status: LessonStatus;
  modifiedAt: Date | null;
  sessionNo?: number;
  lesson: { lessonNo: number } | null;
  class: { name: string; students: unknown[] };
  teacher: { name: string };
  photos: unknown[];
  attendanceRecords: Array<{ status: "PRESENT" | "LATE" | "LEAVE" | "ABSENT" }>;
};

function formatCardDay(date: Date) {
  return date.toLocaleDateString("zh-CN", { timeZone: BUSINESS_TIME_ZONE, month: "2-digit", day: "2-digit" });
}

function formatWeekday(date: Date) {
  return date.toLocaleDateString("zh-CN", { timeZone: BUSINESS_TIME_ZONE, weekday: "short" });
}

function lessonStatusLabel(status: LessonStatus) {
  if (status === "SUBMITTED") return "已提交";
  if (status === "PENDING_REVIEW") return "待审核";
  if (status === "CANCELLED") return "已取消";
  return "未提交";
}

export function LessonTable({
  lessons,
  role,
  groupByToday = false,
  collapsibleCards = false,
  showModifiedAt = false,
}: {
  lessons: LessonRow[];
  role: "ADMIN" | "TEACHER";
  groupByToday?: boolean;
  collapsibleCards?: boolean;
  showModifiedAt?: boolean;
}) {
  const base = role === "ADMIN" ? "/admin" : "/teacher";
  const todayTime = getDbDateOnly().getTime();
  const todayLessons = lessons.filter((lesson) => lesson.lessonDate.getTime() === todayTime);
  const otherLessons = lessons.filter((lesson) => lesson.lessonDate.getTime() !== todayTime);

  const renderLessonCard = (lesson: LessonRow, collapsible = false) => {
    const counts = countStatuses(lesson.attendanceRecords);
    const isToday = lesson.lessonDate.getTime() === todayTime;
    const head = (
      <div className="lesson-card-head">
        <div className="lesson-card-date">
          <span>{isToday ? "今天" : formatWeekday(lesson.lessonDate)}</span>
          <strong>{formatCardDay(lesson.lessonDate)}</strong>
          <em>{formatDate(lesson.lessonDate)}</em>
        </div>
        <div className="lesson-card-main">
          <div className="lesson-card-title-row">
            <strong>{lesson.lesson ? `第 ${lesson.lesson.lessonNo} 次课 · ${lesson.class.name}` : lesson.class.name}</strong>
            <span className={`badge ${lesson.status === "SUBMITTED" ? "ok" : "warn"}`}>{lessonStatusLabel(lesson.status)}</span>
          </div>
          <span>{formatTime(lesson.startTime)}-{formatTime(lesson.endTime)}</span>
        </div>
      </div>
    );
    const body = (
      <>
        <div className="lesson-card-grid">
          <div><span>老师</span><strong>{lesson.teacher.name}</strong></div>
          <div><span>学生</span><strong>{lesson.class.students.length} 人</strong></div>
          <div><span>到课</span><strong>{counts.PRESENT + counts.LATE}/{lesson.class.students.length}</strong></div>
          <div><span>照片</span><strong>{lesson.photos.length} 张</strong></div>
          {showModifiedAt ? <div><span>最后修改</span><strong>{lesson.modifiedAt?.toLocaleString("zh-CN") ?? "-"}</strong></div> : null}
        </div>
        <div className="lesson-card-actions">
          <Link className="btn secondary" href={`${base}/lessons/${lesson.id}`}>详情</Link>
          {lesson.status !== "CANCELLED" ? <Link className="btn" href={`/teacher/lessons/${lesson.id}/attendance`}>{lesson.status === "SUBMITTED" ? "修改考勤" : "进入考勤"}</Link> : null}
        </div>
      </>
    );

    if (collapsible) {
      return (
        <details className={`lesson-card lesson-card-collapsible ${isToday ? "is-today" : ""}`} key={lesson.id}>
          <summary>{head}</summary>
          {body}
        </details>
      );
    }

    return (
      <article className={`lesson-card ${isToday ? "is-today" : ""}`} key={lesson.id}>
        {head}
        {body}
      </article>
    );
  };

  return (
    <>
      <table className="table lesson-table">
        <thead>
          <tr>
            <th>日期</th>
            <th>课次</th>
            <th>时间</th>
            <th>班级</th>
            <th>老师</th>
            <th>学生</th>
            <th>状态</th>
            <th>照片</th>
            {showModifiedAt ? <th>最后修改</th> : null}
            <th>考勤</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {lessons.map((lesson) => {
            const counts = countStatuses(lesson.attendanceRecords);
            return (
              <tr key={lesson.id}>
                <td>{formatDate(lesson.lessonDate)}</td>
                <td>{lesson.lesson ? `第 ${lesson.lesson.lessonNo} 次课${lesson.sessionNo && lesson.sessionNo > 1 ? `-${lesson.sessionNo}` : ""}` : "-"}</td>
                <td>{formatTime(lesson.startTime)}-{formatTime(lesson.endTime)}</td>
                <td>{lesson.class.name}</td>
                <td>{lesson.teacher.name}</td>
                <td>{lesson.class.students.length}</td>
                <td><span className={`badge ${lesson.status === "SUBMITTED" ? "ok" : "warn"}`}>{lessonStatusLabel(lesson.status)}</span></td>
                <td>{lesson.photos.length}</td>
                {showModifiedAt ? <td>{lesson.modifiedAt?.toLocaleString("zh-CN") ?? "-"}</td> : null}
                <td>到课 {counts.PRESENT} / 迟到 {counts.LATE} / 请假 {counts.LEAVE} / 缺勤 {counts.ABSENT}</td>
                <td className="actions">
                  <Link className="btn secondary" href={`${base}/lessons/${lesson.id}`}>详情</Link>
                  {lesson.status !== "CANCELLED" ? <Link className="btn" href={`/teacher/lessons/${lesson.id}/attendance`}>{lesson.status === "SUBMITTED" ? "修改考勤" : "进入考勤"}</Link> : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className={`lesson-card-list ${groupByToday ? "is-grouped" : ""}`}>
        {groupByToday ? (
          <>
            <div className="lesson-card-group is-today-group">
              <div className="lesson-card-group-head">
                <span>当天课程</span>
                <strong>{todayLessons.length} 节</strong>
              </div>
              <div className="lesson-card-group-grid">
                {todayLessons.map((lesson) => renderLessonCard(lesson, true))}
                {todayLessons.length === 0 ? <div className="empty-card">当天暂无课程</div> : null}
              </div>
            </div>
            <div className="lesson-card-group is-other-group">
              <div className="lesson-card-group-head">
                <span>非当天课程</span>
                <strong>{otherLessons.length} 节</strong>
              </div>
              <div className="lesson-card-group-grid">
                {otherLessons.map((lesson) => renderLessonCard(lesson, true))}
                {otherLessons.length === 0 ? <div className="empty-card">非当天暂无课程</div> : null}
              </div>
            </div>
          </>
        ) : lessons.map((lesson) => renderLessonCard(lesson, collapsibleCards))}
        {!groupByToday && lessons.length === 0 ? <div className="empty-card">暂无课程</div> : null}
      </div>
    </>
  );
}

import Link from "next/link";
import type { LessonStatus } from "@prisma/client";
import { ChevronRight } from "lucide-react";

import { countStatuses } from "@/lib/attendance";
import { formatDate, formatTime } from "@/lib/date";

type MobileLesson = {
  id: string;
  lessonDate: Date;
  startTime: Date;
  endTime: Date;
  status: LessonStatus;
  class: { name: string; students: unknown[] };
  teacher: { name: string };
  classroom: { name: string } | null;
  photos: unknown[];
  attendanceRecords: Array<{ status: "PRESENT" | "LATE" | "LEAVE" | "ABSENT" }>;
};

export function MobileLessonCard({
  lesson,
  compact = false,
  attendanceBackHref,
}: {
  lesson: MobileLesson;
  compact?: boolean;
  attendanceBackHref?: string;
}) {
  const counts = countStatuses(lesson.attendanceRecords);
  const attendedCount = counts.PRESENT + counts.LATE;
  const totalCount = lesson.class.students.length;
  const isSubmitted = lesson.status === "SUBMITTED";
  const attendanceHref = attendanceBackHref
    ? `/teacher/app/lessons/${lesson.id}/attendance?back=${encodeURIComponent(attendanceBackHref)}`
    : `/teacher/app/lessons/${lesson.id}/attendance`;

  return (
    <article className={`mobile-lesson-card ${isSubmitted ? "submitted" : "pending"} ${compact ? "compact" : ""}`}>
      <Link className="mobile-lesson-main" href={`/teacher/app/lessons/${lesson.id}`}>
        <div className="mobile-lesson-time">
          <strong>{formatTime(lesson.startTime)}</strong>
          <span>{formatTime(lesson.endTime)}</span>
        </div>
        <div className="mobile-lesson-info">
          <div className="mobile-lesson-title-row">
            <h2>{lesson.class.name}</h2>
            <span className={`mobile-status-pill ${isSubmitted ? "ok" : "warn"}`}>{isSubmitted ? "已提交" : "待点名"}</span>
          </div>
          <p>
            {formatDate(lesson.lessonDate)} · {lesson.classroom?.name ?? "未设置教室"}
          </p>
          <div className="mobile-lesson-metrics">
            <span>{totalCount} 名学生</span>
            <span>到课 {attendedCount}/{totalCount}</span>
            <span>{lesson.photos.length} 张照片</span>
          </div>
        </div>
        <ChevronRight className="mobile-lesson-chevron" size={20} strokeWidth={2.4} />
      </Link>
      {lesson.status !== "CANCELLED" ? (
        <Link className={`mobile-primary-action ${isSubmitted ? "is-edit" : "is-start"}`} href={attendanceHref}>
          {isSubmitted ? "修改考勤" : "开始点名"}
        </Link>
      ) : null}
    </article>
  );
}

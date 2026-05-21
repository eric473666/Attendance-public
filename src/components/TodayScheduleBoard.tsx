import Link from "next/link";

import { formatTime } from "@/lib/date";

type BoardLesson = {
  id: string;
  startTime: Date;
  endTime: Date;
  status: "PENDING" | "PENDING_REVIEW" | "SUBMITTED" | "CANCELLED";
  class: { name: string; students: unknown[] };
  teacher: { id: string; name: string };
  classroom?: { id: string; name: string } | null;
};

type BoardGroup = {
  id: string;
  name: string;
};

export function TodayScheduleBoard({
  groups,
  lessons,
  groupBy,
  detailBasePath,
}: {
  groups: BoardGroup[];
  lessons: BoardLesson[];
  groupBy: "classroom" | "teacher";
  detailBasePath: "/admin/lessons" | "/teacher/lessons";
}) {
  const visibleGroups = groups
    .map((group) => ({
      group,
      lessons: lessons.filter((lesson) =>
        groupBy === "classroom" ? lesson.classroom?.id === group.id : lesson.teacher.id === group.id,
      ),
    }))
    .filter((item) => item.lessons.length > 0);

  return (
    <section className="panel schedule-board-panel">
      {visibleGroups.length > 1 ? <div className="week-scroll-hint">← 左右滑动 →</div> : null}
      {visibleGroups.length > 0 ? (
        <div className="today-board-frame">
          <div className="today-board">
            {visibleGroups.map(({ group, lessons: groupLessons }) => (
              <div className="today-board-column" key={group.id}>
                <div className="today-board-head">
                  <strong>{group.name}</strong>
                  <span>{groupLessons.length} 节</span>
                </div>
                <div className="today-board-body">
                  {groupLessons.map((lesson) => (
                    <Link className={`schedule-mini-card ${lesson.status === "SUBMITTED" ? "submitted" : ""}`} href={`${detailBasePath}/${lesson.id}`} key={lesson.id}>
                      <strong>{formatTime(lesson.startTime)}-{formatTime(lesson.endTime)}</strong>
                      <span>{lesson.class.name}</span>
                      <small>{groupBy === "classroom" ? lesson.teacher.name : lesson.classroom?.name ?? "未设置教室"} · {lesson.class.students.length} 人</small>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : <div className="empty-card">暂无课程</div>}
    </section>
  );
}

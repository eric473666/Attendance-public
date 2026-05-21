import Link from "next/link";

import { HorizontalScrollFrame } from "@/components/HorizontalScrollFrame";
import { getDbDateOnly } from "@/lib/date";

const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

type WeekScheduleItem = {
  id: string;
  class: { name: string; students: unknown[] };
  teacher: { name: string };
  weekday: number;
  startTime: string;
  endTime: string;
  status: "PENDING" | "PENDING_REVIEW" | "SUBMITTED" | "CANCELLED";
  classroom?: { name: string } | null;
};

export function WeekSchedule({
  days,
  schedules,
  detailBasePath,
}: {
  days: Date[];
  schedules: WeekScheduleItem[];
  detailBasePath: "/admin/lessons" | "/teacher/lessons";
}) {
  const todayTime = getDbDateOnly().getTime();
  const visibleDays = days
    .map((day, index) => ({
      day,
      index,
      schedules: schedules.filter((schedule) => schedule.weekday === index + 1),
    }))
    .filter((item) => item.schedules.length > 0);
  const todayVisibleIndex = visibleDays.findIndex((item) => item.day.getTime() === todayTime);
  const scrollFocusDayIndex = todayVisibleIndex > -1 ? Math.max(0, todayVisibleIndex - 1) : -1;

  return (
    <section className="panel week-schedule-panel">
      {visibleDays.length > 1 ? <div className="week-scroll-hint">← 左右滑动 →</div> : null}
      {visibleDays.length > 0 ? (
        <HorizontalScrollFrame className="week-schedule-frame" focusSelector="[data-scroll-focus='today-context']">
          <div className="week-schedule" style={{ "--week-day-count": visibleDays.length } as React.CSSProperties}>
            {visibleDays.map(({ day, index, schedules: daySchedules }, visibleIndex) => {
              const isToday = day.getTime() === todayTime;
              return (
              <div className={`week-day ${isToday ? "today" : ""}`} data-scroll-focus={visibleIndex === scrollFocusDayIndex ? "today-context" : undefined} key={day.toISOString()}>
                <div className="week-day-head">
                  <strong>{weekdays[index]}</strong>
                  <em>{daySchedules.length} 节</em>
                </div>
                <div className="week-day-body">
                  {daySchedules.map((schedule) => {
                    return (
                      <Link className={`week-course ${schedule.status === "SUBMITTED" ? "submitted" : ""}`} href={`${detailBasePath}/${schedule.id}`} key={schedule.id}>
                        <strong>
                          <span>{schedule.startTime}</span>
                          <span>{schedule.endTime}</span>
                        </strong>
                        <span className="week-course-name">{schedule.class.name}</span>
                        <small>
                          <span>{schedule.classroom?.name ?? "未设置教室"}</span>
                          <span>{schedule.class.students.length} 人</span>
                        </small>
                      </Link>
                    );
                  })}
                </div>
              </div>
              );
            })}
          </div>
        </HorizontalScrollFrame>
      ) : <div className="empty-card">暂无课程</div>}
    </section>
  );
}

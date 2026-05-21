import { redirect } from "next/navigation";

import { WeekSchedule } from "@/components/WeekSchedule";
import { requireUser } from "@/lib/auth";
import { formatDate, formatTime, getWeekDays, getWeekRange, toWeekday } from "@/lib/date";
import { lessonListInclude, syncLessonSessionsForDates } from "@/lib/lessons";
import { prisma } from "@/lib/prisma";

export default async function TeacherWeekPage() {
  const user = await requireUser();
  if (!user.teacherId) redirect("/login");
  const week = getWeekRange();
  const weekDays = getWeekDays();
  const weekRangeText = `${formatDate(weekDays[0])} - ${formatDate(weekDays[weekDays.length - 1])}`;
  await syncLessonSessionsForDates(weekDays);
  const lessons = await prisma.lessonSession.findMany({
    where: {
      teacherId: user.teacherId,
      lessonDate: { gte: week.start, lt: week.end },
      status: { not: "CANCELLED" },
    },
    include: lessonListInclude,
    orderBy: [{ lessonDate: "asc" }, { startTime: "asc" }],
  });
  const schedules = lessons.map((lesson) => ({
    id: lesson.id,
    class: lesson.class,
    teacher: lesson.teacher,
    classroom: lesson.classroom,
    weekday: toWeekday(lesson.lessonDate),
    startTime: formatTime(lesson.startTime),
    endTime: formatTime(lesson.endTime),
    status: lesson.status,
  }));

  return (
    <>
      <div className="page-title week-page-title"><h1>本周课程</h1><span className="subtle">{weekRangeText}</span></div>
      <WeekSchedule days={weekDays} schedules={schedules} detailBasePath="/teacher/lessons" />
    </>
  );
}

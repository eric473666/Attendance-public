import { AdminScheduleFilter } from "@/components/AdminScheduleFilter";
import { WeekSchedule } from "@/components/WeekSchedule";
import { formatDate, formatTime, getWeekDays, getWeekRange, toWeekday } from "@/lib/date";
import { lessonListInclude, syncLessonSessionsForDates } from "@/lib/lessons";
import { prisma } from "@/lib/prisma";

export default async function AdminWeekPage({ searchParams }: { searchParams: { view?: string; classroom?: string; teacher?: string } }) {
  const view = searchParams.view === "teacher" ? "teacher" : "classroom";
  const week = getWeekRange();
  const weekDays = getWeekDays();
  const weekRangeText = `${formatDate(weekDays[0])} - ${formatDate(weekDays[weekDays.length - 1])}`;
  await syncLessonSessionsForDates(weekDays);
  const [lessons, classrooms, teachers] = await Promise.all([
    prisma.lessonSession.findMany({
    where: {
      lessonDate: { gte: week.start, lt: week.end },
      status: { not: "CANCELLED" },
      ...(view === "classroom" && searchParams.classroom ? { classroomId: searchParams.classroom } : {}),
      ...(view === "teacher" && searchParams.teacher ? { teacherId: searchParams.teacher } : {}),
    },
    include: lessonListInclude,
    orderBy: [{ lessonDate: "asc" }, { startTime: "asc" }],
    }),
    prisma.classroom.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.teacher.findMany({ where: { status: "ACTIVE", isActive: true }, orderBy: { createdAt: "asc" } }),
  ]);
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
      <section className="panel">
        <AdminScheduleFilter view={view} classroom={searchParams.classroom} teacher={searchParams.teacher} classrooms={classrooms} teachers={teachers} />
      </section>
      <WeekSchedule days={weekDays} schedules={schedules} detailBasePath="/admin/lessons" />
    </>
  );
}

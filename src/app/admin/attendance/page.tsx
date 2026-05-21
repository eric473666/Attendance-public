import { LessonTable } from "@/components/LessonTable";
import { currentMonthValue, currentWeekValue, getMonthRange, getWeekRangeFromValue } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { lessonListInclude } from "@/lib/lessons";

export default async function AdminAttendancePage({ searchParams }: { searchParams: { mode?: string; week?: string; month?: string; classroom?: string; teacher?: string } }) {
  const mode = searchParams.mode === "month" ? "month" : "week";
  const week = searchParams.week ?? currentWeekValue();
  const month = searchParams.month ?? currentMonthValue();
  const { start, end } = mode === "month" ? getMonthRange(month) : getWeekRangeFromValue(week);
  const [lessons, classrooms, teachers] = await Promise.all([
    prisma.lessonSession.findMany({
      where: {
        lessonDate: { gte: start, lt: end },
        ...(searchParams.classroom ? { classroomId: searchParams.classroom } : {}),
        ...(searchParams.teacher ? { teacherId: searchParams.teacher } : {}),
      },
      include: lessonListInclude,
      orderBy: { startTime: "desc" },
    }),
    prisma.classroom.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.teacher.findMany({ where: { status: "ACTIVE", isActive: true }, orderBy: { createdAt: "asc" } }),
  ]);
  return (
    <>
      <div className="page-title"><h1>考勤记录</h1></div>
      <section className="panel"><form className="toolbar admin-filter-toolbar attendance-filter-toolbar"><div className="form-row"><label>范围</label><select className="select" name="mode" defaultValue={mode}><option value="week">按周</option><option value="month">按月</option></select></div><div className="form-row"><label>周</label><input className="input" type="week" name="week" defaultValue={week} /></div><div className="form-row"><label>月份</label><input className="input" type="month" name="month" defaultValue={month} /></div><div className="form-row"><label>教室</label><select className="select" name="classroom" defaultValue={searchParams.classroom ?? ""}><option value="">全部教室</option>{classrooms.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div><div className="form-row"><label>老师</label><select className="select" name="teacher" defaultValue={searchParams.teacher ?? ""}><option value="">全部老师</option>{teachers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div><button className="btn" type="submit">筛选</button></form></section>
      <section className="panel lesson-record-panel"><LessonTable lessons={lessons} role="ADMIN" groupByToday showModifiedAt /></section>
    </>
  );
}

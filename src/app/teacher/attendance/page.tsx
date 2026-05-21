import { redirect } from "next/navigation";
import { LessonTable } from "@/components/LessonTable";
import { requireUser } from "@/lib/auth";
import { currentMonthValue, currentWeekValue, getMonthRange, getWeekRangeFromValue } from "@/lib/date";
import { lessonListInclude } from "@/lib/lessons";
import { prisma } from "@/lib/prisma";

export default async function TeacherAttendancePage({ searchParams }: { searchParams: { mode?: string; week?: string; month?: string; status?: string } }) {
  const user = await requireUser();
  if (!user.teacherId) redirect("/teacher/today");
  const mode = searchParams.mode === "month" ? "month" : "week";
  const status = searchParams.status === "SUBMITTED" || searchParams.status === "PENDING" || searchParams.status === "PENDING_REVIEW" ? searchParams.status : "ALL";
  const week = searchParams.week ?? currentWeekValue();
  const month = searchParams.month ?? currentMonthValue();
  const statusLabel = status === "SUBMITTED" ? "已提交" : status === "PENDING_REVIEW" ? "待审核" : status === "PENDING" ? "未提交" : "全部状态";
  const { start, end } = mode === "month" ? getMonthRange(month) : getWeekRangeFromValue(week);
  const lessons = await prisma.lessonSession.findMany({
    where: {
      teacherId: user.teacherId,
      lessonDate: { gte: start, lt: end },
      ...(status === "ALL" ? {} : { status }),
    },
    include: lessonListInclude,
    orderBy: { startTime: "desc" },
  });
  return (
    <>
      <div className="page-title"><h1>我的考勤记录</h1></div>
      <section className="panel">
        <details className="filter-disclosure">
          <summary>
            <span>筛选条件</span>
            <strong>{mode === "month" ? month : week} · {statusLabel}</strong>
          </summary>
          <form className="toolbar attendance-filter-toolbar">
            <div className="form-row">
              <label>范围</label>
              <select className="select" name="mode" defaultValue={mode}>
                <option value="week">按周</option>
                <option value="month">按月</option>
              </select>
            </div>
            <div className="form-row">
              <label>状态</label>
              <select className="select" name="status" defaultValue={status}>
                <option value="ALL">全部</option>
                <option value="SUBMITTED">已提交</option>
                <option value="PENDING_REVIEW">待审核</option>
                <option value="PENDING">未提交</option>
              </select>
            </div>
            <div className="form-row">
              <label>周</label>
              <input className="input" type="week" name="week" defaultValue={week} />
            </div>
            <div className="form-row">
              <label>月份</label>
              <input className="input" type="month" name="month" defaultValue={month} />
            </div>
            <button className="btn" type="submit">应用筛选</button>
          </form>
        </details>
      </section>
      <section className="panel lesson-record-panel"><LessonTable lessons={lessons} role="TEACHER" groupByToday showModifiedAt /></section>
    </>
  );
}

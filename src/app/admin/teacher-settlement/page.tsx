import { currentMonthValue, getMonthRange } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function TeacherSettlementPage({ searchParams }: { searchParams: { month?: string; teacher?: string; rate?: string } }) {
  const month = searchParams.month ?? currentMonthValue();
  const rate = Number(searchParams.rate ?? 0) || 0;
  const { start, end } = getMonthRange(month);
  const teachers = await prisma.teacher.findMany({
    where: { status: "ACTIVE", isActive: true, ...(searchParams.teacher ? { id: searchParams.teacher } : {}) },
    include: {
      lessons: {
        where: { lessonDate: { gte: start, lt: end }, status: "SUBMITTED" },
        include: { consumptionLedgers: true, attendanceRecords: true, class: true },
      },
    },
    orderBy: { name: "asc" },
  });
  const teacherOptions = await prisma.teacher.findMany({ where: { status: "ACTIVE", isActive: true }, orderBy: { name: "asc" } });
  const rows = teachers.map((teacher) => {
    const consumedLessons = teacher.lessons
      .flatMap((lesson) => lesson.consumptionLedgers)
      .filter((ledger) => ["CONSUME", "UNALLOCATED_CONSUME"].includes(ledger.type))
      .reduce((sum, ledger) => sum + ledger.quantity, 0);
    return {
      teacher,
      lessonCount: teacher.lessons.length,
      attendanceCount: teacher.lessons.reduce((sum, lesson) => sum + lesson.attendanceRecords.length, 0),
      consumedLessons,
    };
  });

  return (
    <>
      <div className="page-title"><h1>老师工资结算</h1></div>
      <section className="panel">
        <form className="toolbar admin-filter-toolbar">
          <div className="form-row"><label>月份</label><input className="input" type="month" name="month" defaultValue={month} /></div>
          <div className="form-row"><label>老师</label><select className="select" name="teacher" defaultValue={searchParams.teacher ?? ""}><option value="">全部老师</option>{teacherOptions.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></div>
          <div className="form-row"><label>课时单价</label><input className="input" type="number" step="0.01" min="0" name="rate" defaultValue={searchParams.rate ?? ""} placeholder="例如 80" /></div>
          <button className="btn" type="submit">查看</button>
        </form>
      </section>
      <section className="panel">
        <table className="table admin-table">
          <thead><tr><th>老师</th><th>提交课程数</th><th>学生人次</th><th>当月课消</th><th>课时单价</th><th>应结工资</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.teacher.id}>
                <td>{row.teacher.name}</td>
                <td>{row.lessonCount}</td>
                <td>{row.attendanceCount}</td>
                <td>{row.consumedLessons}</td>
                <td>{rate || "-"}</td>
                <td>{rate ? Number((row.consumedLessons * rate).toFixed(2)) : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

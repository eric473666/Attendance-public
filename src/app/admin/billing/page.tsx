import { currentMonthValue, getMonthRange } from "@/lib/date";
import { ledgerTypeLabel } from "@/lib/lesson-billing";
import { CLASS_GRADE_OPTIONS } from "@/lib/class-options";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function BillingDashboardPage({ searchParams }: { searchParams: { month?: string; grade?: string; q?: string } }) {
  const month = searchParams.month ?? currentMonthValue();
  const query = searchParams.q?.trim() ?? "";
  const { start, end } = getMonthRange(month);
  const [students, ledgers] = await Promise.all([
    prisma.student.findMany({
      where: {
        status: "ACTIVE",
        ...(searchParams.grade ? { grade: searchParams.grade } : {}),
        ...(query ? { name: { contains: query } } : {}),
      },
      include: {
        lessonPackages: true,
        lessonConsumptionLedgers: {
          where: { createdAt: { gte: start, lt: end } },
          include: { lessonSession: { include: { class: true } }, package: true },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: [{ grade: "asc" }, { name: "asc" }],
    }),
    prisma.lessonConsumptionLedger.findMany({
      where: { createdAt: { gte: start, lt: end } },
      include: { student: true, lessonSession: { include: { class: true } }, package: true },
      orderBy: { createdAt: "desc" },
      take: 120,
    }),
  ]);

  const totalPurchased = students.reduce((sum, student) => sum + student.lessonPackages.reduce((inner, item) => inner + item.totalLessons, 0), 0);
  const totalRemaining = students.reduce((sum, student) => sum + student.lessonPackages.reduce((inner, item) => inner + item.remainingLessons, 0), 0);
  const monthConsumed = ledgers
    .filter((item) => ["CONSUME", "OPENING_CONSUME", "UNALLOCATED_CONSUME"].includes(item.type))
    .reduce((sum, item) => sum + item.quantity, 0);
  const monthRevenue = students.reduce((sum, student) => sum + student.lessonPackages
    .filter((item) => item.createdAt >= start && item.createdAt < end)
    .reduce((inner, item) => inner + item.amountPaid, 0), 0);

  return (
    <>
      <div className="page-title">
        <h1>课消面板</h1>
        <a className="btn" href={`/api/billing/export?month=${month}`}>导出明细</a>
      </div>
      <section className="panel">
        <form className="toolbar admin-filter-toolbar">
          <div className="form-row"><label>月份</label><input className="input" type="month" name="month" defaultValue={month} /></div>
          <div className="form-row"><label>年级</label><select className="select" name="grade" defaultValue={searchParams.grade ?? ""}><option value="">全部年级</option>{CLASS_GRADE_OPTIONS.map((grade) => <option value={grade} key={grade}>{grade}</option>)}</select></div>
          <div className="form-row"><label>学生姓名</label><input className="input" name="q" defaultValue={query} placeholder="搜索学生" /></div>
          <button className="btn" type="submit">查看</button>
        </form>
      </section>

      <section className="stats">
        <div className="stat-card"><span className="subtle">累计购买/赠送</span><strong>{totalPurchased}</strong></div>
        <div className="stat-card"><span className="subtle">当前剩余</span><strong>{totalRemaining}</strong></div>
        <div className="stat-card"><span className="subtle">本月课消</span><strong>{monthConsumed}</strong></div>
        <div className="stat-card"><span className="subtle">本月实收</span><strong>{monthRevenue}</strong></div>
      </section>

      <section className="panel">
        <h2>学生课时账户</h2>
        <table className="table admin-table">
          <thead><tr><th>学生</th><th>年级</th><th>总购买/赠送</th><th>剩余</th><th>本月消耗</th><th>操作</th></tr></thead>
          <tbody>
            {students.map((student) => {
              const total = student.lessonPackages.reduce((sum, item) => sum + item.totalLessons, 0);
              const remaining = student.lessonPackages.reduce((sum, item) => sum + item.remainingLessons, 0);
              const consumed = student.lessonConsumptionLedgers
                .filter((item) => ["CONSUME", "OPENING_CONSUME", "UNALLOCATED_CONSUME"].includes(item.type))
                .reduce((sum, item) => sum + item.quantity, 0);
              return (
                <tr key={student.id}>
                  <td>{student.name}</td>
                  <td>{student.grade ?? "-"}</td>
                  <td>{total}</td>
                  <td>{remaining}</td>
                  <td>{consumed}</td>
                  <td><a className="table-link-btn" href={`/admin/students/${student.id}`}>详情</a></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>课消流水</h2>
        <table className="table admin-table">
          <thead><tr><th>时间</th><th>学生</th><th>类型</th><th>数量</th><th>课程/场次</th><th>批次余额</th></tr></thead>
          <tbody>
            {ledgers.map((item) => (
              <tr key={item.id}>
                <td>{item.createdAt.toLocaleString("zh-CN")}</td>
                <td>{item.student.name}</td>
                <td>{ledgerTypeLabel(item.type)}</td>
                <td>{item.quantity}</td>
                <td>{item.lessonSession ? `${item.lessonSession.class.name} ${item.lessonSession.lessonDate.toLocaleDateString("zh-CN")}` : "-"}</td>
                <td>{item.package?.remainingLessons ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

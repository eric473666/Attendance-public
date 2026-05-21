import { redirect } from "next/navigation";

import { BackButton } from "@/components/BackButton";
import { ATTENDANCE_LABELS, countStatuses } from "@/lib/attendance";
import { CLASS_SUBJECT_OPTIONS } from "@/lib/class-options";
import { currentMonthValue, currentWeekValue, formatDate, formatTime, getMonthRange, getWeekRangeFromValue } from "@/lib/date";
import { ledgerTypeLabel } from "@/lib/lesson-billing";
import { prisma } from "@/lib/prisma";

export default async function AdminStudentAttendancePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { mode?: string; week?: string; month?: string };
}) {
  const student = await prisma.student.findUnique({ where: { id: params.id } });
  if (!student) redirect("/admin/students");

  const mode = searchParams.mode === "month" ? "month" : "week";
  const week = searchParams.week ?? currentWeekValue();
  const month = searchParams.month ?? currentMonthValue();
  const { start, end } = mode === "month" ? getMonthRange(month) : getWeekRangeFromValue(week);

  const records = await prisma.attendanceRecord.findMany({
    where: {
      studentId: student.id,
      lessonSession: {
        lessonDate: { gte: start, lt: end },
        status: { not: "CANCELLED" },
      },
    },
    include: {
      lessonSession: {
        include: {
          class: true,
          teacher: true,
          classroom: true,
        },
      },
    },
    orderBy: { lessonSession: { startTime: "desc" } },
  });
  const [packages, ledgers, classes] = await Promise.all([
    prisma.lessonPackage.findMany({
      where: { studentId: student.id },
      include: { class: true, createdBy: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.lessonConsumptionLedger.findMany({
      where: { studentId: student.id },
      include: { package: true, lessonSession: { include: { class: true } }, operator: true },
      orderBy: { createdAt: "desc" },
      take: 80,
    }),
    prisma.teachingClass.findMany({
      where: { status: "ACTIVE", isActive: true, students: { some: { studentId: student.id, leftAt: null } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const counts = countStatuses(records);
  const consumedLessons = records.reduce((sum, record) => sum + record.consumedLessons, 0);
  const totalPurchasedLessons = packages.reduce((sum, item) => sum + item.purchasedLessons + item.giftedLessons, 0);
  const totalRemainingLessons = packages.reduce((sum, item) => sum + item.remainingLessons, 0);
  const totalLedgerConsumed = ledgers
    .filter((item) => ["CONSUME", "OPENING_CONSUME", "UNALLOCATED_CONSUME"].includes(item.type))
    .reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      <div className="page-title">
        <div className="page-title-main"><BackButton /><h1>{student.name} 上课状况</h1></div>
        <span className="subtle">{mode === "month" ? month : week}</span>
      </div>

      <section className="panel">
        <form className="toolbar admin-filter-toolbar">
          <div className="form-row"><label>范围</label><select className="select" name="mode" defaultValue={mode}><option value="week">本周</option><option value="month">本月</option></select></div>
          <div className="form-row"><label>周</label><input className="input" type="week" name="week" defaultValue={week} /></div>
          <div className="form-row"><label>月份</label><input className="input" type="month" name="month" defaultValue={month} /></div>
          <button className="btn" type="submit">查看</button>
        </form>
      </section>

      <section className="stats">
        <div className="stat-card"><span className="subtle">到课</span><strong>{counts.PRESENT}</strong></div>
        <div className="stat-card"><span className="subtle">迟到</span><strong>{counts.LATE}</strong></div>
        <div className="stat-card"><span className="subtle">请假</span><strong>{counts.LEAVE}</strong></div>
        <div className="stat-card"><span className="subtle">缺勤</span><strong>{counts.ABSENT}</strong></div>
        <div className="stat-card"><span className="subtle">消耗课时</span><strong>{consumedLessons}</strong></div>
        <div className="stat-card"><span className="subtle">总购买/赠送</span><strong>{totalPurchasedLessons}</strong></div>
        <div className="stat-card"><span className="subtle">流水已消耗</span><strong>{totalLedgerConsumed}</strong></div>
        <div className="stat-card"><span className="subtle">剩余课时</span><strong>{totalRemainingLessons}</strong></div>
      </section>

      <section className="panel">
        <h2>新增购买批次</h2>
        <form className="grid-3" action={`/api/students/${student.id}/lesson-packages`} method="post">
          <input type="hidden" name="mode" value="normal" />
          <div className="form-row"><label>班级</label><select className="select" name="classId"><option value="">不指定</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="form-row"><label>课程</label><select className="select" name="subjectTag"><option value="">不指定</option>{CLASS_SUBJECT_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
          <div className="form-row"><label>购买课次</label><input className="input" type="number" step="0.5" min="0" name="purchasedLessons" required /></div>
          <div className="form-row"><label>赠送课次</label><input className="input" type="number" step="0.5" min="0" name="giftedLessons" defaultValue="0" /></div>
          <div className="form-row"><label>实收金额</label><input className="input" type="number" step="0.01" min="0" name="amountPaid" defaultValue="0" /></div>
          <div className="form-row"><label>有效期</label><input className="input" type="date" name="validUntil" /></div>
          <div className="form-row"><label>备注</label><input className="input" name="note" /></div>
          <button className="btn" type="submit">保存购买批次</button>
        </form>
      </section>

      <section className="panel">
        <h2>期初导入</h2>
        <form className="grid-3" action={`/api/students/${student.id}/lesson-packages`} method="post">
          <input type="hidden" name="mode" value="opening" />
          <div className="form-row"><label>班级</label><select className="select" name="classId"><option value="">不指定</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
          <div className="form-row"><label>课程</label><select className="select" name="subjectTag"><option value="">不指定</option>{CLASS_SUBJECT_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
          <div className="form-row"><label>原购买课次</label><input className="input" type="number" step="0.5" min="0" name="originalPurchasedLessons" required /></div>
          <div className="form-row"><label>实收金额</label><input className="input" type="number" step="0.01" min="0" name="amountPaid" defaultValue="0" /></div>
          <div className="form-row"><label>上线前已消耗</label><input className="input" type="number" step="0.5" min="0" name="preSystemConsumedLessons" required /></div>
          <div className="form-row"><label>当前剩余</label><input className="input" type="number" step="0.5" min="0" name="currentRemainingLessons" required /></div>
          <div className="form-row"><label>备注</label><input className="input" name="note" /></div>
          <button className="btn" type="submit">导入期初余额</button>
        </form>
      </section>

      <section className="panel">
        <h2>手动调整</h2>
        <form className="grid-3" action={`/api/students/${student.id}/lesson-adjustments`} method="post">
          <div className="form-row"><label>调整课时</label><input className="input" type="number" step="0.5" name="quantity" placeholder="正数增加，负数仅记流水" required /></div>
          <div className="form-row"><label>原因</label><input className="input" name="reason" /></div>
          <button className="btn" type="submit">保存调整</button>
        </form>
      </section>

      <section className="panel">
        <h2>购买批次</h2>
        <table className="table admin-table">
          <thead><tr><th>创建时间</th><th>班级/课程</th><th>购买</th><th>赠送</th><th>实收</th><th>单价</th><th>剩余</th><th>有效期</th><th>备注</th></tr></thead>
          <tbody>
            {packages.map((item) => (
              <tr key={item.id}>
                <td>{item.createdAt.toLocaleDateString("zh-CN")}</td>
                <td>{item.class?.name ?? item.subjectTag ?? "-"}</td>
                <td>{item.purchasedLessons}</td>
                <td>{item.giftedLessons}</td>
                <td>{item.amountPaid}</td>
                <td>{item.unitPrice}</td>
                <td>{item.remainingLessons}</td>
                <td>{item.validUntil?.toLocaleDateString("zh-CN") ?? "-"}</td>
                <td>{item.note ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>课消流水</h2>
        <table className="table admin-table">
          <thead><tr><th>时间</th><th>类型</th><th>数量</th><th>课程/场次</th><th>批次</th><th>原因</th><th>操作人</th></tr></thead>
          <tbody>
            {ledgers.map((item) => (
              <tr key={item.id}>
                <td>{item.createdAt.toLocaleString("zh-CN")}</td>
                <td>{ledgerTypeLabel(item.type)}</td>
                <td>{item.quantity}</td>
                <td>{item.lessonSession ? `${item.lessonSession.class.name} ${formatDate(item.lessonSession.lessonDate)}` : "-"}</td>
                <td>{item.package ? item.package.createdAt.toLocaleDateString("zh-CN") : "-"}</td>
                <td>{item.reason ?? "-"}</td>
                <td>{item.operator?.name ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <table className="table admin-table">
          <thead><tr><th>日期</th><th>时间</th><th>班级</th><th>老师</th><th>教室</th><th>状态</th><th>消耗课时</th></tr></thead>
          <tbody>
            {records.map((record) => (
              <tr key={record.id}>
                <td>{formatDate(record.lessonSession.lessonDate)}</td>
                <td>{formatTime(record.lessonSession.startTime)}-{formatTime(record.lessonSession.endTime)}</td>
                <td>{record.lessonSession.class.name}</td>
                <td>{record.lessonSession.teacher.name}</td>
                <td>{record.lessonSession.classroom?.name ?? "-"}</td>
                <td>{ATTENDANCE_LABELS[record.status]}</td>
                <td>{record.consumedLessons}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="admin-card-list">
          {records.map((record) => (
            <article className="admin-card" key={record.id}>
              <div className="admin-card-head">
                <strong>{record.lessonSession.class.name}</strong>
                <span>{ATTENDANCE_LABELS[record.status]}</span>
              </div>
              <div className="admin-card-grid">
                <div><span>日期</span><strong>{formatDate(record.lessonSession.lessonDate)}</strong></div>
                <div><span>时间</span><strong>{formatTime(record.lessonSession.startTime)}-{formatTime(record.lessonSession.endTime)}</strong></div>
                <div><span>老师</span><strong>{record.lessonSession.teacher.name}</strong></div>
                <div><span>教室</span><strong>{record.lessonSession.classroom?.name ?? "-"}</strong></div>
                <div><span>消耗课时</span><strong>{record.consumedLessons}</strong></div>
              </div>
            </article>
          ))}
          {records.length === 0 ? <div className="empty-card">暂无上课记录</div> : null}
        </div>
      </section>
    </>
  );
}

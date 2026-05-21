import { redirect } from "next/navigation";

import { changeRequestTypeLabel } from "@/lib/lesson-change-requests";
import { requireTeacher } from "@/lib/auth";
import { formatDate, formatTime, getDbDateOnly } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function TeacherChangeRequestsPage({ searchParams }: { searchParams: { created?: string; error?: string; lessonSessionId?: string } }) {
  const user = await requireTeacher();
  if (!user.teacherId) redirect("/login");

  const [sessions, classes, requests, classrooms] = await Promise.all([
    prisma.lessonSession.findMany({
      where: { teacherId: user.teacherId, lessonDate: { gte: getDbDateOnly() }, status: { not: "CANCELLED" } },
      include: { lesson: true, class: true, classroom: true },
      orderBy: [{ lessonDate: "asc" }, { startTime: "asc" }],
      take: 80,
    }),
    prisma.teachingClass.findMany({
      where: { teacherId: user.teacherId, status: "ACTIVE", isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.lessonChangeRequest.findMany({
      where: { requestedById: user.id },
      include: { class: true, lesson: true, lessonSession: { include: { class: true } }, reviewedBy: true },
      orderBy: { requestedAt: "desc" },
      take: 50,
    }),
    prisma.classroom.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <div className="page-title"><h1>课程变更申请</h1></div>
      {searchParams.created ? <section className="panel"><span className="badge ok">申请已提交，等待管理员审核。</span></section> : null}
      {searchParams.error ? <section className="panel"><span className="badge warn">申请提交失败：{searchParams.error}</span></section> : null}

      <section className="panel">
        <h2>提交申请</h2>
        <form className="grid-3" action="/api/teacher/change-requests" method="post">
          <div className="form-row">
            <label>申请类型</label>
            <select className="select" name="type" required>
              <option value="RESCHEDULE">修改上课时间</option>
              <option value="MAKEUP_SESSION">新增补课</option>
              <option value="SPLIT_SESSION">拆分场次</option>
              <option value="CANCEL_SESSION">取消课程</option>
              <option value="EXTRA_LESSON">新增临时课</option>
            </select>
          </div>
          <div className="form-row">
            <label>目标场次</label>
            <select className="select" name="lessonSessionId" defaultValue={searchParams.lessonSessionId ?? ""}>
              <option value="">新增临时课时可不选</option>
              {sessions.map((session) => (
                <option key={session.id} value={session.id}>
                  {session.lesson ? `第 ${session.lesson.lessonNo} 次课 · ` : ""}{formatDate(session.lessonDate)} {formatTime(session.startTime)}-{formatTime(session.endTime)} · {session.class.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>班级</label>
            <select className="select" name="classId">
              <option value="">跟随目标场次</option>
              {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <div className="form-row"><label>日期</label><input className="input" type="date" name="date" /></div>
          <div className="form-row"><label>开始时间</label><input className="input" type="time" name="startTime" /></div>
          <div className="form-row"><label>结束时间</label><input className="input" type="time" name="endTime" /></div>
          <div className="form-row">
            <label>教室</label>
            <select className="select" name="classroomId">
              <option value="">不调整</option>
              {classrooms.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </div>
          <div className="form-row"><label>原因</label><input className="input" name="reason" /></div>
          <div className="form-row"><label>备注</label><input className="input" name="note" /></div>
          <button className="btn" type="submit">提交申请</button>
        </form>
      </section>

      <section className="panel">
        <h2>我的申请</h2>
        <table className="table admin-table">
          <thead><tr><th>类型</th><th>班级/课次</th><th>状态</th><th>申请时间</th><th>审核备注</th></tr></thead>
          <tbody>
            {requests.map((item) => (
              <tr key={item.id}>
                <td>{changeRequestTypeLabel(item.type)}</td>
                <td>{item.class?.name ?? item.lessonSession?.class.name ?? "-"}{item.lesson ? ` · 第 ${item.lesson.lessonNo} 次课` : ""}</td>
                <td>{item.status}</td>
                <td>{item.requestedAt.toLocaleString("zh-CN")}</td>
                <td>{item.reviewNote ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

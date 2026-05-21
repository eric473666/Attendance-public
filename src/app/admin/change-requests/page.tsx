import { changeRequestTypeLabel } from "@/lib/lesson-change-requests";
import { formatDate, formatTime } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function payloadValue(payload: unknown, key: string) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return "";
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
}

export default async function AdminChangeRequestsPage({ searchParams }: { searchParams: { error?: string } }) {
  const [requests, teachers, classrooms] = await Promise.all([
    prisma.lessonChangeRequest.findMany({
      where: { status: "PENDING" },
      include: {
        requestedBy: true,
        class: true,
        lesson: true,
        lessonSession: { include: { class: true, teacher: true, classroom: true, lesson: true } },
      },
      orderBy: { requestedAt: "asc" },
    }),
    prisma.teacher.findMany({ where: { status: "ACTIVE", isActive: true }, orderBy: { name: "asc" } }),
    prisma.classroom.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <div className="page-title"><h1>待审核课程变更</h1></div>
      {searchParams.error ? <section className="panel"><span className="badge warn">{searchParams.error}</span></section> : null}

      <section className="panel">
        <table className="table admin-table">
          <thead>
            <tr>
              <th>申请</th>
              <th>目标</th>
              <th>原因</th>
              <th>修改后批准</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((item) => {
              const payload = item.payloadJson;
              return (
                <tr key={item.id}>
                  <td>
                    <strong>{changeRequestTypeLabel(item.type)}</strong>
                    <div className="subtle">{item.requestedBy.name} · {item.requestedAt.toLocaleString("zh-CN")}</div>
                  </td>
                  <td>
                    {item.class?.name ?? item.lessonSession?.class.name ?? "-"}
                    {item.lesson ?? item.lessonSession?.lesson ? ` · 第 ${(item.lesson ?? item.lessonSession?.lesson)?.lessonNo} 次课` : ""}
                    {item.lessonSession ? (
                      <div className="subtle">
                        原场次 {formatDate(item.lessonSession.lessonDate)} {formatTime(item.lessonSession.startTime)}-{formatTime(item.lessonSession.endTime)}
                      </div>
                    ) : null}
                  </td>
                  <td>{item.reason ?? item.requestNote ?? "-"}</td>
                  <td>
                    <form className="grid-3" action={`/api/admin/change-requests/${item.id}/review`} method="post">
                      <input type="hidden" name="action" value="approve" />
                      <div className="form-row"><label>日期</label><input className="input" type="date" name="date" defaultValue={payloadValue(payload, "date")} /></div>
                      <div className="form-row"><label>开始</label><input className="input" type="time" name="startTime" defaultValue={payloadValue(payload, "startTime")} /></div>
                      <div className="form-row"><label>结束</label><input className="input" type="time" name="endTime" defaultValue={payloadValue(payload, "endTime")} /></div>
                      <div className="form-row">
                        <label>老师</label>
                        <select className="select" name="teacherId" defaultValue={payloadValue(payload, "teacherId") || item.lessonSession?.teacherId || ""}>
                          <option value="">不调整</option>
                          {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
                        </select>
                      </div>
                      <div className="form-row">
                        <label>教室</label>
                        <select className="select" name="classroomId" defaultValue={payloadValue(payload, "classroomId") || item.lessonSession?.classroomId || ""}>
                          <option value="">不调整</option>
                          {classrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}
                        </select>
                      </div>
                      <div className="form-row"><label>审核备注</label><input className="input" name="reviewNote" /></div>
                      <button className="btn" type="submit">批准</button>
                    </form>
                  </td>
                  <td>
                    <form action={`/api/admin/change-requests/${item.id}/review`} method="post">
                      <input type="hidden" name="action" value="reject" />
                      <input className="input" name="reviewNote" placeholder="驳回备注" />
                      <button className="table-link-btn" type="submit">驳回</button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {requests.length === 0 ? <div className="empty-card">暂无待审核申请。</div> : null}
      </section>
    </>
  );
}

import { prisma } from "@/lib/prisma";

export default async function SettingsPage() {
  const [campuses, classrooms] = await Promise.all([
    prisma.campus.findMany({ where: { isActive: true }, orderBy: { createdAt: "asc" } }),
    prisma.classroom.findMany({ where: { isActive: true }, include: { campus: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <div className="page-title"><h1>系统设置</h1></div>
      <section className="panel">
        <p>扣课规则：到课、迟到默认扣 1 课时；请假、缺勤默认扣 0 课时。后续可扩展为可配置规则。</p>
        <p className="subtle">老师提交考勤会记录 IP、设备信息和可选 GPS；位置异常只标记，不阻止提交。</p>
      </section>

      <section className="panel">
        <h2>新增校区</h2>
        <form className="grid-3" action="/api/settings/campuses" method="post">
          <div className="form-row"><label>校区名称</label><input className="input" name="name" required /></div>
          <div className="form-row"><label>纬度</label><input className="input" type="number" step="0.000001" name="latitude" /></div>
          <div className="form-row"><label>经度</label><input className="input" type="number" step="0.000001" name="longitude" /></div>
          <div className="form-row"><label>容许半径/米</label><input className="input" type="number" name="allowedRadiusMeters" defaultValue="500" /></div>
          <div className="form-row"><label>备注</label><input className="input" name="note" /></div>
          <button className="btn" type="submit">保存校区</button>
        </form>
      </section>

      <section className="panel">
        <h2>教室校区绑定</h2>
        <table className="table admin-table">
          <thead><tr><th>教室</th><th>当前校区</th><th>绑定</th></tr></thead>
          <tbody>
            {classrooms.map((classroom) => (
              <tr key={classroom.id}>
                <td>{classroom.name}</td>
                <td>{classroom.campus?.name ?? "-"}</td>
                <td>
                  <form className="toolbar" action={`/api/settings/classrooms/${classroom.id}/campus`} method="post">
                    <select className="select" name="campusId" defaultValue={classroom.campusId ?? ""}>
                      <option value="">未绑定</option>
                      {campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
                    </select>
                    <button className="table-link-btn" type="submit">保存</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

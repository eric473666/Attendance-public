import Link from "next/link";

import { DisclosurePanel } from "@/components/DisclosurePanel";
import { CLASS_GRADE_OPTIONS, CLASS_SUBJECT_OPTIONS } from "@/lib/class-options";
import { prisma } from "@/lib/prisma";

export default async function TeachersPage({ searchParams }: { searchParams: { edit?: string; archived?: string; q?: string; grade?: string; subject?: string; error?: string } }) {
  const showingArchived = searchParams.archived === "1";
  const query = searchParams.q?.trim() ?? "";
  const baseTeachers = await prisma.teacher.findMany({
    where: {
      status: showingArchived ? "ARCHIVED" : "ACTIVE",
      ...(query ? { OR: [{ name: { contains: query } }, { phone: { contains: query } }, { user: { username: { contains: query } } }] } : {}),
    },
    include: { user: true, classes: true },
    orderBy: { createdAt: "desc" },
  });
  const teachers = baseTeachers.filter((teacher) => {
    const subjectTags = Array.isArray(teacher.subjectTags) ? teacher.subjectTags.map(String) : [];
    return (
      (!searchParams.grade || teacher.classes.some((item) => item.gradeTag === searchParams.grade)) &&
      (!searchParams.subject ||
        subjectTags.includes(searchParams.subject) ||
        teacher.classes.some((item) => item.subjectTag === searchParams.subject))
    );
  });
  const editingTeacher = !showingArchived && searchParams.edit ? teachers.find((teacher) => teacher.id === searchParams.edit) : null;

  return (
    <>
      <div className="page-title">
        <h1>{showingArchived ? "停用老师" : "老师管理"}</h1>
        <Link className="btn secondary" href={showingArchived ? "/admin/teachers" : "/admin/teachers?archived=1"}>
          {showingArchived ? "返回在职老师" : "查看停用老师"}
        </Link>
      </div>

      {searchParams.error ? <section className="panel"><span className="badge warn">请检查姓名、账号和密码，账号不能重复</span></section> : null}

      {showingArchived ? (
        <section className="panel">
          <form className="grid-3" action="/admin/teachers" method="get">
            <input type="hidden" name="archived" value="1" />
            <div className="form-row"><label>年级</label><select className="select" name="grade" defaultValue={searchParams.grade ?? ""}><option value="">全部年级</option>{CLASS_GRADE_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}</select></div>
            <div className="form-row"><label>学科</label><select className="select" name="subject" defaultValue={searchParams.subject ?? ""}><option value="">全部学科</option>{CLASS_SUBJECT_OPTIONS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></div>
            <div className="form-row filter-search"><label>搜索停用老师</label><input className="input" name="q" defaultValue={query} /></div>
            <button className="btn" type="submit">搜索</button>
          </form>
        </section>
      ) : (
        <DisclosurePanel buttonLabel="新增老师" defaultOpen={Boolean(editingTeacher)}>
          <form className="grid-3" action="/api/teachers" method="post">
            {editingTeacher ? <input type="hidden" name="id" value={editingTeacher.id} /> : null}
            <div className="form-row"><label>姓名</label><input className="input" name="name" defaultValue={editingTeacher?.name ?? ""} required /></div>
            <div className="form-row"><label>登录账号</label><input className="input" name="username" defaultValue={editingTeacher?.user?.username ?? ""} required /></div>
            <div className="form-row"><label>{editingTeacher ? "重置密码" : "初始密码"}</label><input className="input" name="password" defaultValue={editingTeacher ? "" : "local-teacher-password"} placeholder={editingTeacher ? "留空不修改" : ""} /></div>
            <div className="form-row"><label>电话</label><input className="input" name="phone" defaultValue={editingTeacher?.phone ?? ""} /></div>
            <div className="form-row"><label>备注</label><input className="input" name="note" defaultValue={editingTeacher?.note ?? ""} /></div>
            <button className="btn" type="submit">{editingTeacher ? "保存老师" : "新增老师"}</button>
          </form>
        </DisclosurePanel>
      )}

      {!showingArchived ? (
        <section className="panel">
          <form className="toolbar admin-filter-toolbar" action="/admin/teachers">
            <div className="form-row"><label>年级</label><select className="select" name="grade" defaultValue={searchParams.grade ?? ""}><option value="">全部年级</option>{CLASS_GRADE_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}</select></div>
            <div className="form-row"><label>学科</label><select className="select" name="subject" defaultValue={searchParams.subject ?? ""}><option value="">全部学科</option>{CLASS_SUBJECT_OPTIONS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></div>
            <div className="form-row filter-search"><label>搜索老师</label><input className="input" name="q" defaultValue={query} /></div>
            <button className="btn" type="submit">筛选</button>
          </form>
        </section>
      ) : null}

      <section className="panel">
        <table className="table admin-table">
          <thead><tr><th>姓名</th><th>账号</th><th>电话</th><th>负责年级</th><th>可访问学科</th><th>状态</th><th>创建时间</th><th>操作</th></tr></thead>
          <tbody>
            {teachers.map((teacher) => (
              <tr key={teacher.id}>
                <td>{teacher.name}</td>
                <td>{teacher.user?.username ?? "-"}</td>
                <td>{teacher.phone ?? "-"}</td>
                <td>{Array.from(new Set(teacher.classes.map((item) => item.gradeTag).filter(Boolean))).join("、") || "-"}</td>
                <td>{Array.isArray(teacher.subjectTags) ? teacher.subjectTags.join("、") : "-"}</td>
                <td>{teacher.status === "ACTIVE" ? "在职" : "已停用"}</td>
                <td>{teacher.createdAt.toLocaleDateString("zh-CN")}</td>
                <td className="actions">
                  {!showingArchived ? <a className="table-link-btn" href={`/admin/teachers?edit=${teacher.id}`}>修改</a> : null}
                  <form action={`/api/teachers/${teacher.id}/toggle`} method="post">
                    <button className="table-link-btn" type="submit">{teacher.status === "ACTIVE" ? "停用" : "恢复"}</button>
                  </form>
                  {!showingArchived ? (
                    <form action={`/api/teachers/${teacher.id}/reset-password`} method="post"><button className="table-link-btn" type="submit">重置密码</button></form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="admin-card-list">
          {teachers.map((teacher) => (
            <details className="admin-card admin-card-collapsible" key={teacher.id}>
              <summary className="admin-card-head">
                <strong>{teacher.name}</strong>
                <span>{teacher.status === "ACTIVE" ? "在职" : "已停用"}</span>
              </summary>
              <div className="admin-card-grid">
                <div><span>账号</span><strong>{teacher.user?.username ?? "-"}</strong></div>
                <div><span>电话</span><strong>{teacher.phone ?? "-"}</strong></div>
                <div><span>负责年级</span><strong>{Array.from(new Set(teacher.classes.map((item) => item.gradeTag).filter(Boolean))).join("、") || "-"}</strong></div>
                <div><span>可访问学科</span><strong>{Array.isArray(teacher.subjectTags) ? teacher.subjectTags.join("、") : "-"}</strong></div>
                <div><span>创建时间</span><strong>{teacher.createdAt.toLocaleDateString("zh-CN")}</strong></div>
              </div>
              <div className="admin-card-actions">
                {!showingArchived ? <a className="table-link-btn" href={`/admin/teachers?edit=${teacher.id}`}>修改</a> : null}
                <form action={`/api/teachers/${teacher.id}/toggle`} method="post">
                  <button className="table-link-btn" type="submit">{teacher.status === "ACTIVE" ? "停用" : "恢复"}</button>
                </form>
                {!showingArchived ? (
                  <form action={`/api/teachers/${teacher.id}/reset-password`} method="post"><button className="table-link-btn" type="submit">重置密码</button></form>
                ) : null}
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

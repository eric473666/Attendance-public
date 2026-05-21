import Link from "next/link";

import { ClassStudentPicker } from "@/components/ClassStudentPicker";
import { DisclosurePanel } from "@/components/DisclosurePanel";
import { CLASS_GRADE_OPTIONS, CLASS_SUBJECT_OPTIONS } from "@/lib/class-options";
import { prisma } from "@/lib/prisma";

export default async function ClassesPage({ searchParams }: { searchParams: { error?: string; edit?: string; archived?: string; q?: string; grade?: string; subject?: string; teacher?: string } }) {
  const showingArchived = searchParams.archived === "1";
  const query = searchParams.q?.trim() ?? "";
  const [classes, teachers, students] = await Promise.all([
    prisma.teachingClass.findMany({
      where: {
        status: showingArchived ? "ARCHIVED" : "ACTIVE",
        ...(searchParams.grade ? { gradeTag: searchParams.grade } : {}),
        ...(searchParams.subject ? { subjectTag: searchParams.subject } : {}),
        ...(searchParams.teacher ? { teacherId: searchParams.teacher } : {}),
        ...(query ? { OR: [{ name: { contains: query } }, { gradeTag: { contains: query } }, { subjectTag: { contains: query } }] } : {}),
      },
      include: { teacher: true, students: { where: { leftAt: null }, include: { student: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.teacher.findMany({ where: { status: "ACTIVE", isActive: true } }),
    prisma.student.findMany({ where: { status: "ACTIVE" } }),
  ]);
  const editingClass = !showingArchived && searchParams.edit ? classes.find((item) => item.id === searchParams.edit) : null;

  return (
    <>
      <div className="page-title">
        <h1>{showingArchived ? "已结课班级" : "班级管理"}</h1>
        <Link className="btn secondary" href={showingArchived ? "/admin/classes" : "/admin/classes?archived=1"}>
          {showingArchived ? "返回进行中班级" : "查看已结课班级"}
        </Link>
      </div>

      {searchParams.error ? <section className="panel"><span className="badge warn">请检查班级、老师、学生和时间配置</span></section> : null}

      {showingArchived ? (
        <section className="panel">
          <form className="grid-3" action="/admin/classes" method="get">
            <input type="hidden" name="archived" value="1" />
            <div className="form-row"><label>年级</label><select className="select" name="grade" defaultValue={searchParams.grade ?? ""}><option value="">全部年级</option>{CLASS_GRADE_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}</select></div>
            <div className="form-row"><label>学科</label><select className="select" name="subject" defaultValue={searchParams.subject ?? ""}><option value="">全部学科</option>{CLASS_SUBJECT_OPTIONS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></div>
            <div className="form-row"><label>老师</label><select className="select" name="teacher" defaultValue={searchParams.teacher ?? ""}><option value="">全部老师</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></div>
            <div className="form-row filter-search"><label>搜索历史班级</label><input className="input" name="q" defaultValue={query} /></div>
            <button className="btn" type="submit">搜索</button>
          </form>
        </section>
      ) : (
        <DisclosurePanel buttonLabel="新增班级" defaultOpen={Boolean(editingClass)}>
          <form className="form-grid" action="/api/classes" method="post">
            {editingClass ? <input type="hidden" name="id" value={editingClass.id} /> : null}
            <div className="grid-3">
              <div className="form-row"><label>年级</label><select className="select" name="gradeTag" defaultValue={editingClass?.gradeTag ?? undefined} required>{CLASS_GRADE_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}</select></div>
              <div className="form-row"><label>科目</label><select className="select" name="subjectTag" defaultValue={editingClass?.subjectTag ?? undefined} required>{CLASS_SUBJECT_OPTIONS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></div>
              <div className="form-row"><label>默认老师</label><select className="select" name="teacherId" defaultValue={editingClass?.teacherId ?? ""}><option value="">未指定</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
              <div className="form-row"><label>总课次</label><input className="input" type="number" min="1" name="totalLessons" defaultValue={editingClass ? editingClass.totalLessons ?? "" : 16} placeholder="托管课留空为长期" /></div>
              <div className="form-row"><label>备注</label><input className="input" name="note" defaultValue={editingClass?.note ?? ""} /></div>
            </div>
            <ClassStudentPicker students={students} gradeOptions={CLASS_GRADE_OPTIONS} initialSelectedIds={editingClass?.students.map((link) => link.studentId) ?? []} />
            <button className="btn" type="submit">{editingClass ? "保存班级" : "新增班级"}</button>
          </form>
        </DisclosurePanel>
      )}

      {!showingArchived ? (
        <section className="panel">
          <form className="toolbar admin-filter-toolbar" action="/admin/classes">
            <div className="form-row"><label>年级</label><select className="select" name="grade" defaultValue={searchParams.grade ?? ""}><option value="">全部年级</option>{CLASS_GRADE_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}</select></div>
            <div className="form-row"><label>学科</label><select className="select" name="subject" defaultValue={searchParams.subject ?? ""}><option value="">全部学科</option>{CLASS_SUBJECT_OPTIONS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></div>
            <div className="form-row"><label>老师</label><select className="select" name="teacher" defaultValue={searchParams.teacher ?? ""}><option value="">全部老师</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></div>
            <div className="form-row filter-search"><label>搜索班级</label><input className="input" name="q" defaultValue={query} /></div>
            <button className="btn" type="submit">筛选</button>
          </form>
        </section>
      ) : null}

      <section className="panel">
        <table className="table admin-table">
          <thead><tr><th>班级</th><th>年级</th><th>科目</th><th>老师</th><th>总课次</th><th>学生</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            {classes.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.gradeTag ?? "-"}</td>
                <td>{item.subjectTag ?? "-"}</td>
                <td>{item.teacher?.name ?? "-"}</td>
                <td>{item.totalLessons ?? "-"}</td>
                <td>{item.students.map((link) => link.student.name).join("、")}</td>
                <td>{item.status === "ACTIVE" ? "进行中" : "已结课"}</td>
                <td className="actions">
                  {!showingArchived ? <a className="table-link-btn" href={`/admin/classes?edit=${item.id}`}>修改</a> : null}
                  <Link className="table-link-btn" href={`/admin/classes/${item.id}/lessons`}>课次</Link>
                  <form action={`/api/classes/${item.id}/toggle`} method="post">
                    <button className="table-link-btn" type="submit">{item.status === "ACTIVE" ? "结课归档" : "恢复"}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="admin-card-list">
          {classes.map((item) => (
            <details className="admin-card admin-card-collapsible" key={item.id}>
              <summary className="admin-card-head">
                <strong>{item.name}<em>{item.teacher?.name ?? "-"}</em></strong>
                <span>{item.status === "ACTIVE" ? "进行中" : "已结课"}</span>
              </summary>
              <div className="admin-card-grid">
                <div><span>年级</span><strong>{item.gradeTag ?? "-"}</strong></div>
                <div><span>科目</span><strong>{item.subjectTag ?? "-"}</strong></div>
                <div><span>老师</span><strong>{item.teacher?.name ?? "-"}</strong></div>
                <div><span>总课次</span><strong>{item.totalLessons ?? "-"}</strong></div>
                <div><span>学生</span><strong>{item.students.map((link) => link.student.name).join("、") || "-"}</strong></div>
              </div>
              <div className="admin-card-actions">
                {!showingArchived ? <a className="table-link-btn" href={`/admin/classes?edit=${item.id}`}>修改</a> : null}
                <Link className="table-link-btn" href={`/admin/classes/${item.id}/lessons`}>课次</Link>
                <form action={`/api/classes/${item.id}/toggle`} method="post">
                  <button className="table-link-btn" type="submit">{item.status === "ACTIVE" ? "结课归档" : "恢复"}</button>
                </form>
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

import Link from "next/link";

import { DisclosurePanel } from "@/components/DisclosurePanel";
import { MultiSubjectSelect } from "@/components/MultiSubjectSelect";
import { CLASS_GRADE_OPTIONS, CLASS_SUBJECT_OPTIONS, STUDENT_AGE_OPTIONS } from "@/lib/class-options";
import { prisma } from "@/lib/prisma";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: { archived?: string; imported?: string; error?: string; q?: string; grade?: string; subject?: string };
}) {
  const showingArchived = searchParams.archived === "1";
  const query = searchParams.q?.trim() ?? "";
  const subject = searchParams.subject;
  const rawStudents = await prisma.student.findMany({
    where: {
      status: showingArchived ? "ARCHIVED" : "ACTIVE",
      ...(searchParams.grade ? { grade: searchParams.grade } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query } },
              { parentPhone: { contains: query } },
              { grade: { contains: query } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });
  const students = subject
    ? rawStudents.filter((student) => Array.isArray(student.subjectTags) && student.subjectTags.includes(subject))
    : rawStudents;

  return (
    <>
      <div className="page-title">
        <h1>{showingArchived ? "历史学生" : "学生管理"}</h1>
        <Link className="btn secondary" href={showingArchived ? "/admin/students" : "/admin/students?archived=1"}>
          {showingArchived ? "返回在读学生" : "查看历史学生"}
        </Link>
      </div>

      {searchParams.imported ? <section className="panel"><span className="badge ok">已导入 {searchParams.imported} 名学生</span></section> : null}
      {searchParams.error ? <section className="panel"><span className="badge warn">请检查学生姓名、年龄、年级和学科</span></section> : null}

      {showingArchived ? (
        <section className="panel">
          <form className="grid-3" action="/admin/students" method="get">
            <input type="hidden" name="archived" value="1" />
            <div className="form-row"><label>年级</label><select className="select" name="grade" defaultValue={searchParams.grade ?? ""}><option value="">全部年级</option>{CLASS_GRADE_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}</select></div>
            <div className="form-row"><label>学科</label><select className="select" name="subject" defaultValue={searchParams.subject ?? ""}><option value="">全部学科</option>{CLASS_SUBJECT_OPTIONS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></div>
            <div className="form-row filter-search"><label>搜索历史学生</label><input className="input" name="q" defaultValue={query} /></div>
            <button className="btn" type="submit">搜索</button>
          </form>
        </section>
      ) : (
        <>
          <DisclosurePanel buttonLabel="新增学生">
            <form className="form-grid" action="/api/students" method="post">
              <div className="grid-3">
                <div className="form-row"><label>学生姓名</label><input className="input" name="name" required /></div>
                <div className="form-row"><label>年龄</label><select className="select" name="age" required>{STUDENT_AGE_OPTIONS.map((age) => <option key={age} value={age}>{age} 岁</option>)}</select></div>
                <div className="form-row"><label>年级</label><select className="select" name="grade" required>{CLASS_GRADE_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}</select></div>
                <div className="form-row"><label>家长电话</label><input className="input" name="parentPhone" /></div>
                <div className="form-row"><label>备注</label><input className="input" name="note" /></div>
                <div className="form-row"><label>学科</label><MultiSubjectSelect subjects={CLASS_SUBJECT_OPTIONS} /></div>
              </div>
              <button className="btn full" type="submit">新增学生</button>
            </form>
          </DisclosurePanel>

          <DisclosurePanel buttonLabel="批量导入学生">
            <form className="form-grid" action="/api/students/import" method="post">
              <div className="form-row">
                <label>批量导入学生</label>
                <textarea className="textarea import-textarea" name="importText" placeholder={"学生姓名\t年龄\t年级\t学科\t家长电话\t备注\n小明\t9\t三年级\t语文、数学\t13800000000\t可选备注"} />
              </div>
              <button className="btn" type="submit">批量导入</button>
            </form>
          </DisclosurePanel>
        </>
      )}

      {!showingArchived ? (
        <section className="panel">
          <form className="toolbar admin-filter-toolbar" action="/admin/students">
            <div className="form-row"><label>年级</label><select className="select" name="grade" defaultValue={searchParams.grade ?? ""}><option value="">全部年级</option>{CLASS_GRADE_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}</select></div>
            <div className="form-row"><label>学科</label><select className="select" name="subject" defaultValue={searchParams.subject ?? ""}><option value="">全部学科</option>{CLASS_SUBJECT_OPTIONS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></div>
            <div className="form-row filter-search"><label>搜索学生</label><input className="input" name="q" defaultValue={query} /></div>
            <button className="btn" type="submit">筛选</button>
          </form>
        </section>
      ) : null}

      <section className="panel">
        <table className="table admin-table">
          <thead><tr><th>姓名</th><th>年龄</th><th>年级</th><th>学科</th><th>家长电话</th><th>状态</th><th>创建时间</th><th>操作</th></tr></thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.id}>
                <td>{student.name}</td>
                <td>{student.age ? `${student.age} 岁` : "-"}</td>
                <td>{student.grade ?? "-"}</td>
                <td>{Array.isArray(student.subjectTags) ? student.subjectTags.join("、") : "-"}</td>
                <td>{student.parentPhone ?? "-"}</td>
                <td>{student.status === "ACTIVE" ? "在读" : "已归档"}</td>
                <td>{student.createdAt.toLocaleDateString("zh-CN")}</td>
                <td className="actions">
                  <Link className="table-link-btn" href={`/admin/students/${student.id}/edit`}>修改</Link>
                  <Link className="table-link-btn" href={`/admin/students/${student.id}`}>上课状况</Link>
                  <Link className="table-link-btn" href="/admin/reports/monthly">月报</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="admin-card-list">
          {students.map((student) => (
            <details className="admin-card admin-card-collapsible" key={student.id}>
              <summary className="admin-card-head">
                <strong>{student.name}</strong>
                <span>{student.status === "ACTIVE" ? "在读" : "已归档"}</span>
              </summary>
              <div className="admin-card-grid">
                <div><span>年龄</span><strong>{student.age ? `${student.age} 岁` : "-"}</strong></div>
                <div><span>年级</span><strong>{student.grade ?? "-"}</strong></div>
                <div><span>学科</span><strong>{Array.isArray(student.subjectTags) ? student.subjectTags.join("、") : "-"}</strong></div>
                <div><span>家长电话</span><strong>{student.parentPhone ?? "-"}</strong></div>
                <div><span>创建时间</span><strong>{student.createdAt.toLocaleDateString("zh-CN")}</strong></div>
              </div>
              <div className="admin-card-actions">
                <Link className="table-link-btn" href={`/admin/students/${student.id}/edit`}>修改</Link>
                <Link className="table-link-btn" href={`/admin/students/${student.id}`}>上课状况</Link>
                <Link className="table-link-btn" href="/admin/reports/monthly">月报</Link>
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

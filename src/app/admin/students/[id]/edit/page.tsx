import { redirect } from "next/navigation";

import { BackButton } from "@/components/BackButton";
import { MultiSubjectSelect } from "@/components/MultiSubjectSelect";
import { CLASS_GRADE_OPTIONS, CLASS_SUBJECT_OPTIONS, STUDENT_AGE_OPTIONS } from "@/lib/class-options";
import { prisma } from "@/lib/prisma";

export default async function EditStudentPage({
  params,
}: {
  params: { id: string };
}) {
  const student = await prisma.student.findUnique({
    where: { id: params.id },
  });
  if (!student) redirect("/admin/students");
  const selectedSubjects = Array.isArray(student.subjectTags) ? student.subjectTags.filter((item): item is string => typeof item === "string") : [];

  return (
    <>
      <div className="page-title">
        <div className="page-title-main">
          <BackButton />
          <h1>修改学生</h1>
        </div>
      </div>

      <section className="panel">
        <form className="form-grid" action="/api/students" method="post">
          <input type="hidden" name="id" value={student.id} />
          <div className="grid-3">
            <div className="form-row">
              <label>学生姓名</label>
              <input className="input" name="name" defaultValue={student.name} required />
            </div>
            <div className="form-row">
              <label>年龄</label>
              <select className="select" name="age" defaultValue={student.age ?? ""} required>
                {STUDENT_AGE_OPTIONS.map((age) => <option key={age} value={age}>{age} 岁</option>)}
              </select>
            </div>
            <div className="form-row">
              <label>年级</label>
              <select className="select" name="grade" defaultValue={student.grade ?? ""} required>
                {CLASS_GRADE_OPTIONS.map((grade) => <option key={grade} value={grade}>{grade}</option>)}
              </select>
            </div>
            <div className="form-row">
              <label>家长电话</label>
              <input className="input" name="parentPhone" defaultValue={student.parentPhone ?? ""} />
            </div>
            <div className="form-row">
              <label>备注</label>
              <input className="input" name="note" defaultValue={student.note ?? ""} />
            </div>
            <div className="form-row">
              <label>学科</label>
              <MultiSubjectSelect subjects={CLASS_SUBJECT_OPTIONS} defaultSelected={selectedSubjects} />
            </div>
            <div className="form-row">
              <label>账号密码</label>
              <input className="input" name="accountPassword" placeholder="留空不修改" />
            </div>
          </div>
          <button className="btn full" type="submit">保存修改</button>
        </form>
        <div className="tag-list" id="student-account">
          <span className="badge">学生账号：{student.name}</span>
          <span className="subtle">账号随学生姓名保存，密码由学生在学生端“我的”里修改。</span>
        </div>
      </section>

      <section className="panel">
        <h2>学生状态</h2>
        <div className="student-status-actions">
          <span className={student.status === "ACTIVE" ? "badge ok" : "badge"}>{student.status === "ACTIVE" ? "在读" : "已归档"}</span>
          <form action={`/api/students/${student.id}/toggle`} method="post">
            <button className={student.status === "ACTIVE" ? "btn danger" : "btn secondary"} type="submit">
              {student.status === "ACTIVE" ? "归档学生" : "恢复为在读"}
            </button>
          </form>
        </div>
      </section>

    </>
  );
}

import { currentMonthValue } from "@/lib/date";
import { getMonthlyReport } from "@/lib/reports";
import { GradeStudentFilter } from "@/components/GradeStudentFilter";
import { CLASS_GRADE_OPTIONS, CLASS_SUBJECT_OPTIONS } from "@/lib/class-options";
import { prisma } from "@/lib/prisma";

export default async function MonthlyReportPage({ searchParams }: { searchParams: { month?: string; student?: string; teacher?: string; grade?: string; subject?: string } }) {
  const month = searchParams.month ?? currentMonthValue();
  const [report, students, teachers] = await Promise.all([
    getMonthlyReport(month),
    prisma.student.findMany({ where: { status: "ACTIVE" }, orderBy: { createdAt: "asc" } }),
    prisma.teacher.findMany({ where: { status: "ACTIVE", isActive: true }, orderBy: { createdAt: "asc" } }),
  ]);
  const selectedStudentName = students.find((student) => student.id === searchParams.student)?.name;
  const selectedTeacherName = teachers.find((teacher) => teacher.id === searchParams.teacher)?.name;
  const studentRows = report.students.filter((row) =>
    (!selectedStudentName || row.name === selectedStudentName) &&
    (!searchParams.grade || row.grade === searchParams.grade),
  );
  const teacherRows = report.teachers.filter((row) => !selectedTeacherName || row.name === selectedTeacherName);
  const classRows = report.classes.filter((row) =>
    (!selectedTeacherName || row.teacherName === selectedTeacherName) &&
    (!searchParams.grade || row.name.includes(searchParams.grade)) &&
    (!searchParams.subject || row.name.includes(searchParams.subject)),
  );
  return (
    <>
      <div className="page-title"><h1>月度统计</h1><a className="btn" href={`/api/reports/monthly/export?month=${month}`}>导出 Excel</a></div>
      <section className="panel"><form className="toolbar admin-filter-toolbar"><div className="form-row"><label>月份</label><input className="input" type="month" name="month" defaultValue={month} /></div><GradeStudentFilter students={students} grades={CLASS_GRADE_OPTIONS} initialGrade={searchParams.grade ?? ""} initialStudent={searchParams.student ?? ""} /><div className="form-row"><label>老师</label><select className="select" name="teacher" defaultValue={searchParams.teacher ?? ""}><option value="">全部老师</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div><div className="form-row"><label>学科</label><select className="select" name="subject" defaultValue={searchParams.subject ?? ""}><option value="">全部学科</option>{CLASS_SUBJECT_OPTIONS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></div><button className="btn" type="submit">查看</button></form></section>
      <section className="panel"><h2>学生月度课时</h2><table className="table admin-table"><thead><tr><th>学生</th><th>年级</th><th>到课</th><th>迟到</th><th>请假</th><th>缺勤</th><th>消耗课时</th></tr></thead><tbody>{studentRows.map((r) => <tr key={r.name}><td>{r.name}</td><td>{r.grade}</td><td>{r.presentCount}</td><td>{r.lateCount}</td><td>{r.leaveCount}</td><td>{r.absentCount}</td><td>{r.consumedLessons}</td></tr>)}</tbody></table><div className="admin-card-list">{studentRows.map((r) => <article className="admin-card" key={r.name}><div className="admin-card-head"><strong>{r.name}</strong><span>{r.grade}</span></div><div className="admin-card-grid"><div><span>到课</span><strong>{r.presentCount}</strong></div><div><span>迟到</span><strong>{r.lateCount}</strong></div><div><span>请假</span><strong>{r.leaveCount}</strong></div><div><span>缺勤</span><strong>{r.absentCount}</strong></div><div><span>消耗课时</span><strong>{r.consumedLessons}</strong></div></div></article>)}</div></section>
      <section className="panel"><h2>老师月度统计</h2><table className="table admin-table"><thead><tr><th>老师</th><th>课程节数</th><th>学生人次</th><th>消耗课时</th></tr></thead><tbody>{teacherRows.map((r) => <tr key={r.name}><td>{r.name}</td><td>{r.lessonCount}</td><td>{r.studentAttendances}</td><td>{r.consumedLessons}</td></tr>)}</tbody></table><div className="admin-card-list">{teacherRows.map((r) => <article className="admin-card" key={r.name}><div className="admin-card-head"><strong>{r.name}</strong></div><div className="admin-card-grid"><div><span>课程节数</span><strong>{r.lessonCount}</strong></div><div><span>学生人次</span><strong>{r.studentAttendances}</strong></div><div><span>消耗课时</span><strong>{r.consumedLessons}</strong></div></div></article>)}</div></section>
      <section className="panel"><h2>班级月度统计</h2><table className="table admin-table"><thead><tr><th>班级</th><th>老师</th><th>课程节数</th><th>学生人次</th><th>消耗课时</th></tr></thead><tbody>{classRows.map((r) => <tr key={r.name}><td>{r.name}</td><td>{r.teacherName}</td><td>{r.lessonCount}</td><td>{r.studentAttendances}</td><td>{r.consumedLessons}</td></tr>)}</tbody></table><div className="admin-card-list">{classRows.map((r) => <article className="admin-card" key={r.name}><div className="admin-card-head"><strong>{r.name}</strong><span>{r.teacherName}</span></div><div className="admin-card-grid"><div><span>课程节数</span><strong>{r.lessonCount}</strong></div><div><span>学生人次</span><strong>{r.studentAttendances}</strong></div><div><span>消耗课时</span><strong>{r.consumedLessons}</strong></div></div></article>)}</div></section>
    </>
  );
}

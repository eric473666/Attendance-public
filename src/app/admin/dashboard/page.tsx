import { LessonTable } from "@/components/LessonTable";
import { getTodayLessonsForAdmin } from "@/lib/lessons";

export default async function AdminDashboardPage() {
  const lessons = await getTodayLessonsForAdmin();
  const submitted = lessons.filter((lesson) => lesson.status === "SUBMITTED");
  const pendingCount = lessons.length - submitted.length;
  const records = lessons.flatMap((lesson) => lesson.attendanceRecords);
  const arrivedStudents = records.filter((record) => record.status === "PRESENT" || record.status === "LATE").length;
  const absentStudents = records.filter((record) => record.status === "LEAVE" || record.status === "ABSENT").length;
  const expectedStudents = lessons.reduce((sum, lesson) => sum + lesson.class.students.length, 0);
  const uncheckedStudents = Math.max(0, expectedStudents - records.length);
  const activeTeachers = new Set(lessons.map((lesson) => lesson.teacherId)).size;

  return (
    <>
      <div className="page-title"><h1>今日概览</h1><span className="subtle">内部自用版</span></div>
      <section className="stats">
        <div className="stat-card stat-card-wide"><span className="subtle">提交情况</span><strong>{submitted.length}/{lessons.length}</strong><em>已提交 / 总课程</em></div>
        <div className="stat-card"><span className="subtle">今日总课程</span><strong>{lessons.length}</strong></div>
        <div className="stat-card"><span className="subtle">未提交课程</span><strong>{pendingCount}</strong></div>
        <div className="stat-card"><span className="subtle">今日到位学生</span><strong>{arrivedStudents}</strong></div>
        <div className="stat-card"><span className="subtle">缺课学生</span><strong>{absentStudents}</strong></div>
        <div className="stat-card"><span className="subtle">未到学生</span><strong>{uncheckedStudents}</strong></div>
        <div className="stat-card"><span className="subtle">上课老师</span><strong>{activeTeachers}</strong></div>
      </section>
      <section className="panel lesson-record-panel"><LessonTable lessons={lessons} role="ADMIN" collapsibleCards /></section>
    </>
  );
}

import { ConfirmSubmitButton } from "@/components/ConfirmSubmitButton";
import { DisclosurePanel } from "@/components/DisclosurePanel";
import { GradeStudentFilter } from "@/components/GradeStudentFilter";
import { ScheduleClassSelector } from "@/components/ScheduleClassSelector";
import { ScheduleTimeFields } from "@/components/ScheduleTimeFields";
import { CLASS_GRADE_OPTIONS, CLASS_SUBJECT_OPTIONS } from "@/lib/class-options";
import { prisma } from "@/lib/prisma";

const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

function dateInputValue(date?: Date | null) {
  return date ? date.toISOString().slice(0, 10) : "";
}

type ScheduleWithRelations = Awaited<ReturnType<typeof prisma.courseSchedule.findMany>>[number] & {
  class: { name: string; gradeTag: string | null; subjectTag: string | null };
  teacher: { name: string };
  classroom: { name: string } | null;
};

function formatWeekday(value: number) {
  return weekdays[value - 1] ?? "-";
}

export default async function SchedulesPage({ searchParams }: { searchParams: { edit?: string; teacher?: string; grade?: string; subject?: string; student?: string } }) {
  const [schedules, classes, teachers, classrooms, students] = await Promise.all([
    prisma.courseSchedule.findMany({
      where: {
        ...(searchParams.teacher ? { teacherId: searchParams.teacher } : {}),
        class: {
          ...(searchParams.grade ? { gradeTag: searchParams.grade } : {}),
          ...(searchParams.subject ? { subjectTag: searchParams.subject } : {}),
          ...(searchParams.student ? { students: { some: { studentId: searchParams.student, leftAt: null } } } : {}),
        },
      },
      include: { class: true, teacher: true, classroom: true },
      orderBy: [{ class: { gradeTag: "desc" } }, { class: { subjectTag: "asc" } }, { weekday: "asc" }, { startTime: "asc" }],
    }),
    prisma.teachingClass.findMany({ where: { isActive: true, status: "ACTIVE" }, orderBy: [{ gradeTag: "desc" }, { subjectTag: "asc" }, { name: "asc" }] }),
    prisma.teacher.findMany({ where: { isActive: true, status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.classroom.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.student.findMany({ where: { status: "ACTIVE" }, orderBy: { createdAt: "asc" } }),
  ]);
  const editingSchedule = searchParams.edit ? schedules.find((schedule) => schedule.id === searchParams.edit) : null;
  const selectedWeekdays = new Set(editingSchedule ? [editingSchedule.weekday] : [1]);
  const scheduleStartTime = editingSchedule?.startTime ?? "14:00";
  const scheduleEndTime = editingSchedule?.endTime ?? "15:30";
  const dayTimes = editingSchedule ? [{ weekday: editingSchedule.weekday, startTime: editingSchedule.startTime, endTime: editingSchedule.endTime }] : [];

  return (
    <>
      <div className="page-title"><h1>课程表</h1></div>
      <DisclosurePanel buttonLabel={editingSchedule ? "修改课程表" : "新增课程表"} defaultOpen={Boolean(editingSchedule)}>
        <form className="grid-3" action="/api/schedules" method="post">
          {editingSchedule ? <input type="hidden" name="id" value={editingSchedule.id} /> : null}
          <ScheduleClassSelector
            classes={classes.map((item) => ({ id: item.id, name: item.name, gradeTag: item.gradeTag, subjectTag: item.subjectTag }))}
            grades={CLASS_GRADE_OPTIONS}
            subjects={CLASS_SUBJECT_OPTIONS}
            initialClassId={editingSchedule?.classId}
          />
          <div className="form-row"><label>老师</label><select className="select" name="teacherId" defaultValue={editingSchedule?.teacherId} required>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          <div className="form-row"><label>状态</label><select className="select" name="isActive" defaultValue={editingSchedule?.isActive === false ? "false" : "true"}><option value="true">启用</option><option value="false">停用</option></select></div>
          <div className="form-row schedule-weekday-picker"><label>星期</label><div className="weekday-checks">{weekdays.map((w, i) => <label key={w}><input type="checkbox" name="weekdays" value={i + 1} defaultChecked={selectedWeekdays.has(i + 1)} />{w}</label>)}</div></div>
          <div className="form-row"><label>开始日期</label><input className="input" type="date" name="startDate" defaultValue={dateInputValue(editingSchedule?.startDate)} required /></div>
          <div className="form-row"><label>结束日期</label><input className="input" type="date" name="endDate" defaultValue={dateInputValue(editingSchedule?.endDate)} /></div>
          <ScheduleTimeFields weekdays={weekdays} defaultStartTime={scheduleStartTime} defaultEndTime={scheduleEndTime} dayTimes={dayTimes} />
          <div className="form-row"><label>教室</label><select className="select" name="classroomId" defaultValue={editingSchedule?.classroomId ?? ""}><option value="">未指定</option>{classrooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
          <button className="btn" type="submit">{editingSchedule ? "保存课程表" : "新增课程表"}</button>
        </form>
      </DisclosurePanel>

      <section className="panel">
        <form className="toolbar admin-filter-toolbar" action="/admin/schedules">
          <GradeStudentFilter students={students} grades={CLASS_GRADE_OPTIONS} initialGrade={searchParams.grade ?? ""} initialStudent={searchParams.student ?? ""} />
          <div className="form-row"><label>课程</label><select className="select" name="subject" defaultValue={searchParams.subject ?? ""}><option value="">全部课程</option>{CLASS_SUBJECT_OPTIONS.map((subject) => <option key={subject} value={subject}>{subject}</option>)}</select></div>
          <div className="form-row"><label>老师</label><select className="select" name="teacher" defaultValue={searchParams.teacher ?? ""}><option value="">全部老师</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
          <button className="btn" type="submit">筛选</button>
        </form>
      </section>

      <section className="panel">
        <table className="table admin-table">
          <thead><tr><th>班级</th><th>老师</th><th>星期</th><th>日期范围</th><th>时间</th><th>教室</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            {schedules.map((s: ScheduleWithRelations) => (
              <tr key={s.id}>
                <td>{s.class.name}</td>
                <td>{s.teacher.name}</td>
                <td>{formatWeekday(s.weekday)}</td>
                <td>{s.startDate?.toLocaleDateString("zh-CN") ?? "-"} 至 {s.endDate?.toLocaleDateString("zh-CN") ?? "长期"}</td>
                <td>{s.startTime}-{s.endTime}</td>
                <td>{s.classroom?.name ?? "-"}</td>
                <td>{s.isActive ? "启用" : "停用"}</td>
                <td className="actions">
                  <a className="table-link-btn" href={`/admin/schedules?edit=${s.id}`}>修改</a>
                  <ConfirmSubmitButton action={`/api/schedules/${s.id}/delete`} title="确认删除课程表？" description="删除后不再按该规则生成课程；已生成课程会保留，但会解除与该课程表的关联。" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="admin-card-list">
          {schedules.map((s: ScheduleWithRelations) => (
            <details className="admin-card admin-card-collapsible" key={s.id}>
              <summary className="admin-card-head"><strong>{s.class.name}<em>{s.teacher.name}</em></strong><span>{s.isActive ? "启用" : "停用"}</span></summary>
              <div className="admin-card-grid">
                <div><span>老师</span><strong>{s.teacher.name}</strong></div>
                <div><span>星期</span><strong>{formatWeekday(s.weekday)}</strong></div>
                <div><span>日期范围</span><strong>{s.startDate?.toLocaleDateString("zh-CN") ?? "-"} 至 {s.endDate?.toLocaleDateString("zh-CN") ?? "长期"}</strong></div>
                <div><span>时间</span><strong>{s.startTime}-{s.endTime}</strong></div>
                <div><span>教室</span><strong>{s.classroom?.name ?? "-"}</strong></div>
              </div>
              <div className="admin-card-actions">
                <a className="table-link-btn" href={`/admin/schedules?edit=${s.id}`}>修改</a>
                <ConfirmSubmitButton action={`/api/schedules/${s.id}/delete`} title="确认删除课程表？" description="删除后不再按该规则生成课程；已生成课程会保留，但会解除与该课程表的关联。" />
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}

import { redirect } from "next/navigation";

import { AttendanceQuickActions, AttendanceSubmitButton } from "@/components/AttendanceTools";
import { BackButton } from "@/components/BackButton";
import { PhotoPicker } from "@/components/PhotoPicker";
import { ATTENDANCE_LABELS } from "@/lib/attendance";
import { requireUser } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/date";
import { getLessonDetail } from "@/lib/lessons";

const statuses = ["PRESENT", "LATE", "LEAVE", "ABSENT"] as const;

export default async function AttendancePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  const user = await requireUser();
  const lesson = await getLessonDetail(params.id);
  if (!lesson) redirect(user.role === "ADMIN" ? "/admin/today" : "/teacher/today");
  if (user.role === "TEACHER" && lesson.teacherId !== user.teacherId) redirect("/teacher/today");

  const existing = new Map(lesson.attendanceRecords.map((record) => [record.studentId, record.status]));
  const attendanceFormId = `attendance-form-${lesson.id}`;
  const isTeacherSubmitted = lesson.status === "SUBMITTED" && user.role === "TEACHER";
  const isEditingSubmitted = lesson.status === "SUBMITTED";

  return (
    <>
      <div className="page-title">
        <div className="page-title-main">
          <BackButton />
          <div className="title-with-status">
            <h1>点名考勤</h1>
            <span className={`badge ${lesson.status === "SUBMITTED" ? "ok" : "warn"}`}>{lesson.status === "SUBMITTED" ? "已提交" : lesson.status === "PENDING_REVIEW" ? "待审核" : "未提交"}</span>
          </div>
        </div>
        <a className="btn secondary" href={`/teacher/change-requests?lessonSessionId=${lesson.id}`}>调整时间/临时加课</a>
      </div>

      {searchParams.error ? (
        <div className="panel">
          <span className="badge warn">{searchParams.error}</span>
        </div>
      ) : null}

      <section className="panel attendance-overview-card">
        <div className="attendance-overview-grid">
          <div><span>班级</span><strong>{lesson.class.name}</strong></div>
          <div><span>老师</span><strong>{lesson.teacher.name}</strong></div>
          <div><span>时间</span><strong>{formatTime(lesson.startTime)}-{formatTime(lesson.endTime)}</strong></div>
          <div><span>学生</span><strong>{lesson.class.students.length} 人</strong></div>
        </div>
      </section>

      <section className="panel">
        <h2>课堂照片</h2>
        <PhotoPicker existingPhotos={lesson.photos} lessonId={lesson.id} disabled={isTeacherSubmitted} />
      </section>

      <form id={attendanceFormId} className="form-grid" action={`/api/lessons/${lesson.id}/attendance`} method="post">
        <section className="panel student-list">
          <AttendanceQuickActions formId={attendanceFormId} />
          {lesson.class.students.map((link) => (
            <div className="student-attendance" key={link.studentId}>
              <strong>{link.student.name}</strong>
              <div className="status-options">
                <input type="hidden" name="studentId" value={link.studentId} />
                {statuses.map((status) => (
                  <label key={status}>
                    <input
                      type="radio"
                      name={`status-${link.studentId}`}
                      value={status}
                      data-attendance-status={status}
                      defaultChecked={(existing.get(link.studentId) ?? "PRESENT") === status}
                    />
                    {ATTENDANCE_LABELS[status]}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section className="panel form-grid">
          <div className="form-row">
            <label>课堂备注</label>
            <textarea className="textarea" name="note" defaultValue={lesson.note ?? ""} />
          </div>
          <AttendanceSubmitButton
            formId={attendanceFormId}
            existingPhotoCount={lesson.photos.length}
            confirmBeforeSubmit={isEditingSubmitted}
            confirmMessage="确认保存本次考勤修改？老师端每节课最多可修改 5 次。"
          >
            {isEditingSubmitted ? "保存修改" : "提交考勤"}
          </AttendanceSubmitButton>
        </section>
      </form>
    </>
  );
}

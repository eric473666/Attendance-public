import { redirect } from "next/navigation";

import { MobileAttendanceSubmitButton, MobileMarkAllPresentButton } from "@/components/mobile-teacher/MobileAttendanceSubmitBar";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { PhotoPicker } from "@/components/PhotoPicker";
import { ATTENDANCE_LABELS } from "@/lib/attendance";
import { requireTeacher } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/date";
import { getLessonDetail } from "@/lib/lessons";

const statuses = ["PRESENT", "LATE", "LEAVE", "ABSENT"] as const;

function getBackHref(back?: string) {
  if (!back) return "/teacher/app/today";
  try {
    const decoded = decodeURIComponent(back);
    return decoded.startsWith("/teacher/app") ? decoded : "/teacher/app/today";
  } catch {
    return "/teacher/app/today";
  }
}

export default async function TeacherAppAttendancePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string; back?: string; mode?: string };
}) {
  const user = await requireTeacher();
  const lesson = await getLessonDetail(params.id);
  if (!lesson || lesson.teacherId !== user.teacherId) redirect("/teacher/app");

  const existing = new Map(lesson.attendanceRecords.map((record) => [record.studentId, record.status]));
  const formId = `mobile-attendance-form-${lesson.id}`;
  const backHref = getBackHref(searchParams.back);
  const changeMode = searchParams.mode === "change";
  const dateValue = lesson.lessonDate.toISOString().slice(0, 10);
  const startValue = formatTime(lesson.startTime);
  const endValue = formatTime(lesson.endTime);

  return (
    <>
      <MobilePageHeader title="点名考勤" eyebrow={lesson.class.name} backHref={backHref} />

      <section className="mobile-detail-card compact">
        <div className="mobile-detail-head">
          <div>
            <h2>{startValue}-{endValue}</h2>
            <span>
              {formatDate(lesson.lessonDate)} · {lesson.class.students.length} 名学生
            </span>
          </div>
          <span className={`mobile-status-pill ${lesson.status === "SUBMITTED" ? "ok" : "warn"}`}>
            {lesson.status === "SUBMITTED" ? "已提交" : lesson.status === "PENDING_REVIEW" ? "待审核" : "待点名"}
          </span>
        </div>
        <div className="mobile-schedule-editor">
          <label>
            <span>日期</span>
            <input form={formId} type="date" name="actualDate" defaultValue={dateValue} disabled={lesson.status === "SUBMITTED"} />
          </label>
          <label>
            <span>开始</span>
            <input form={formId} type="time" name="actualStartTime" defaultValue={startValue} disabled={lesson.status === "SUBMITTED"} />
          </label>
          <label>
            <span>结束</span>
            <input form={formId} type="time" name="actualEndTime" defaultValue={endValue} disabled={lesson.status === "SUBMITTED"} />
          </label>
        </div>
      </section>

      {searchParams.error ? <div className="mobile-inline-alert">{searchParams.error}</div> : null}

      <section className="mobile-photo-upload-card">
          <div className="mobile-section-head">
            <div>
              <span>课堂照片</span>
              <h2>上传凭证</h2>
            </div>
          </div>
          <PhotoPicker existingPhotos={lesson.photos} lessonId={lesson.id} disabled={lesson.status === "SUBMITTED"} />
      </section>

      <form id={formId} className="mobile-attendance-form" action="/api/mobile/teacher/attendance/submit" method="post" encType="multipart/form-data">
        <input type="hidden" name="lessonSessionId" value={lesson.id} />
        {changeMode ? <input type="hidden" name="forceScheduleReview" value="1" /> : null}

        <section className="mobile-student-list-card">
          <div className="mobile-student-list-head">
            <div>
              <span>学生名单</span>
              <h2>选择考勤状态</h2>
            </div>
            <MobileMarkAllPresentButton formId={formId} />
          </div>

          <div className="mobile-student-attendance-list">
            {lesson.class.students.map((link) => (
              <article className="mobile-student-attendance-item" key={link.studentId}>
                <input type="hidden" name="studentId" value={link.studentId} />
                <strong>{link.student.name}</strong>
                <div className="mobile-status-control">
                  {statuses.map((status) => (
                    <label key={status}>
                      <input
                        type="radio"
                        name={`status-${link.studentId}`}
                        value={status}
                        defaultChecked={(existing.get(link.studentId) ?? "PRESENT") === status}
                      />
                      <span>{ATTENDANCE_LABELS[status]}</span>
                    </label>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mobile-section">
          <label className="mobile-note-field">
            <span>课堂备注</span>
            <textarea name="note" defaultValue={lesson.note ?? ""} placeholder="可填写课堂情况、异常说明" />
          </label>
        </section>

        <div className="mobile-bottom-action inline">
          <MobileAttendanceSubmitButton
            formId={formId}
            existingPhotoCount={lesson.photos.length}
            submitLabel={lesson.status === "SUBMITTED" ? "保存修改" : "提交考勤"}
          />
        </div>
      </form>
    </>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";

import { MobileEmptyState } from "@/components/mobile-teacher/MobileEmptyState";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { ATTENDANCE_LABELS, countStatuses } from "@/lib/attendance";
import { requireTeacher } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/date";
import { getLessonDetail } from "@/lib/lessons";

export default async function TeacherAppLessonDetailPage({ params }: { params: { id: string } }) {
  const user = await requireTeacher();
  const lesson = await getLessonDetail(params.id);
  if (!lesson || lesson.teacherId !== user.teacherId) redirect("/teacher/app");

  const counts = countStatuses(lesson.attendanceRecords);
  const totalCount = lesson.class.students.length;
  const submitted = lesson.status === "SUBMITTED";
  const statusLabel = lesson.status === "SUBMITTED" ? "已提交" : lesson.status === "PENDING_REVIEW" ? "待审核" : "待点名";

  return (
    <>
      <MobilePageHeader title="课程详情" eyebrow="考勤" backHref="/teacher/app/today" />

      <section className="mobile-detail-card">
        <div className="mobile-detail-head">
          <div>
            <h2>{lesson.class.name}</h2>
            <span>{formatDate(lesson.lessonDate)} · {formatTime(lesson.startTime)}-{formatTime(lesson.endTime)}</span>
          </div>
          <span className={`mobile-status-pill ${submitted ? "ok" : "warn"}`}>{statusLabel}</span>
        </div>
        <div className="mobile-detail-grid">
          <div><span>教室</span><strong>{lesson.classroom?.name ?? "未设置"}</strong></div>
          <div><span>学生</span><strong>{totalCount} 人</strong></div>
          <div><span>到课</span><strong>{counts.PRESENT + counts.LATE}/{totalCount}</strong></div>
          <div><span>照片</span><strong>{lesson.photos.length} 张</strong></div>
        </div>
        {lesson.note ? <p className="mobile-detail-note">{lesson.note}</p> : null}
      </section>

      <section className="mobile-section">
        <div className="mobile-section-head">
          <div>
            <span>学生</span>
            <h2>考勤明细</h2>
          </div>
        </div>
        <div className="mobile-student-result-list">
          {lesson.attendanceRecords.map((record) => (
            <article key={record.id}>
              <div>
                <strong>{record.student.name}</strong>
                <span>{record.note || "无备注"}</span>
              </div>
              <span className="mobile-status-pill">{ATTENDANCE_LABELS[record.status]}</span>
            </article>
          ))}
          {lesson.attendanceRecords.length === 0 ? <MobileEmptyState title="尚未提交考勤" description="完成点名后会在这里看到学生明细。" /> : null}
        </div>
      </section>

      <section className="mobile-section">
        <div className="mobile-section-head">
          <div>
            <span>照片</span>
            <h2>课堂凭证</h2>
          </div>
        </div>
        <div className="mobile-photo-grid">
          {lesson.photos.map((photo) => (
            <a href={photo.fileUrl} target="_blank" key={photo.id}>
              <img src={photo.fileUrl} alt={photo.fileName ?? "课堂照片"} />
            </a>
          ))}
          {lesson.photos.length === 0 ? <MobileEmptyState title="暂无课堂照片" /> : null}
        </div>
      </section>

      <div className="mobile-bottom-action-spacer" />
      <div className="mobile-bottom-action">
        <Link href={`/teacher/app/lessons/${lesson.id}/attendance`}>{submitted ? "修改考勤" : "开始点名"}</Link>
      </div>
    </>
  );
}


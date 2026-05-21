import { redirect } from "next/navigation";

import { MobileEmptyState } from "@/components/mobile-teacher/MobileEmptyState";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { requireParent } from "@/lib/auth";
import { formatDate } from "@/lib/date";
import { getParentStudent, getStudentPortalSummary, lessonTimeText, parentAttendanceLabel } from "@/lib/parent-portal";

export default async function ParentStudentPage({ params }: { params: { id: string } }) {
  const user = await requireParent();
  const link = await getParentStudent(user.id, params.id);
  if (!link) redirect("/parent/app");
  const summary = await getStudentPortalSummary(link.studentId);

  return (
    <>
      <MobilePageHeader title={link.student.name} eyebrow={link.student.grade ?? "学生详情"} backHref="/parent/app" />

      <section className="mobile-hero-panel compact parent-hero-panel">
        <div>
          <span>总购买</span>
          <strong>{summary.totalPurchased}</strong>
        </div>
        <div>
          <span>已消耗</span>
          <strong>{summary.totalConsumed}</strong>
        </div>
        <div>
          <span>剩余</span>
          <strong>{summary.totalRemaining}</strong>
        </div>
      </section>

      <section className="mobile-section">
        <div className="mobile-section-head">
          <div>
            <span>课时账户</span>
            <h2>购买批次</h2>
          </div>
        </div>
        <div className="parent-ledger-list">
          {summary.packages.map((item) => (
            <article className="parent-ledger-card" key={item.id}>
              <div>
                <strong>{item.class?.name ?? item.subjectTag ?? "通用课时"}</strong>
                <span>{item.createdAt.toLocaleDateString("zh-CN")}</span>
              </div>
              <div>
                <span>购买 {item.purchasedLessons}+赠送 {item.giftedLessons}</span>
                <strong>剩余 {item.remainingLessons}</strong>
              </div>
            </article>
          ))}
          {summary.packages.length === 0 ? <MobileEmptyState title="暂无课时批次" /> : null}
        </div>
      </section>

      <section className="mobile-section">
        <div className="mobile-section-head">
          <div>
            <span>日历</span>
            <h2>近期课程</h2>
          </div>
        </div>
        <div className="parent-ledger-list">
          {summary.upcomingLessons.map((lesson) => (
            <article className="parent-ledger-card" key={lesson.id}>
              <div>
                <strong>{lesson.class.name}</strong>
                <span>{lessonTimeText(lesson)}</span>
              </div>
              <small>{lesson.teacher.name} · {lesson.classroom?.name ?? "未设置教室"}</small>
            </article>
          ))}
          {summary.upcomingLessons.length === 0 ? <MobileEmptyState title="暂无近期课程" /> : null}
        </div>
      </section>

      <section className="mobile-section">
        <div className="mobile-section-head">
          <div>
            <span>出勤</span>
            <h2>上课记录与照片</h2>
          </div>
        </div>
        <div className="parent-record-list">
          {summary.recentRecords.map((record) => (
            <article className="parent-record-card" key={record.id}>
              <div className="parent-record-head">
                <div>
                  <strong>{record.lessonSession.class.name}</strong>
                  <span>{lessonTimeText(record.lessonSession)}</span>
                </div>
                <em>{parentAttendanceLabel(record.status)}</em>
              </div>
              <div className="parent-record-meta">
                <span>{record.lessonSession.teacher.name}</span>
                <span>扣课 {record.consumedLessons}</span>
                <span>{formatDate(record.createdAt)}</span>
              </div>
              {record.lessonSession.photos.length > 0 ? (
                <div className="parent-photo-grid">
                  {record.lessonSession.photos.map((photo) => (
                    <a href={photo.fileUrl} target="_blank" key={photo.id}>
                      <img src={photo.fileUrl} alt={photo.fileName ?? "课堂照片"} />
                    </a>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
          {summary.recentRecords.length === 0 ? <MobileEmptyState title="暂无上课记录" /> : null}
        </div>
      </section>
    </>
  );
}

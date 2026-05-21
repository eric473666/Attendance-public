import Link from "next/link";

import { MobileEmptyState } from "@/components/mobile-teacher/MobileEmptyState";
import { MobilePageHeader } from "@/components/mobile-teacher/MobilePageHeader";
import { requireParent } from "@/lib/auth";
import { getParentStudents, getStudentPortalSummary, lessonTimeText, parentAttendanceLabel } from "@/lib/parent-portal";

export default async function ParentRecordsPage() {
  const user = await requireParent();
  const links = await getParentStudents(user.id);
  const records = (
    await Promise.all(
      links.map(async (link) => {
        const summary = await getStudentPortalSummary(link.studentId);
        return summary.recentRecords.map((record) => ({ record, student: link.student }));
      }),
    )
  )
    .flat()
    .sort((a, b) => b.record.lessonSession.startTime.getTime() - a.record.lessonSession.startTime.getTime());

  return (
    <>
      <MobilePageHeader title="上课记录" eyebrow="出勤与照片" />
      <section className="mobile-section">
        <div className="parent-record-list">
          {records.map(({ record, student }) => (
            <Link className="parent-record-card" href={`/parent/app/students/${student.id}`} key={record.id}>
              <div className="parent-record-head">
                <div>
                  <strong>{student.name} · {record.lessonSession.class.name}</strong>
                  <span>{lessonTimeText(record.lessonSession)}</span>
                </div>
                <em>{parentAttendanceLabel(record.status)}</em>
              </div>
              <div className="parent-record-meta">
                <span>{record.lessonSession.teacher.name}</span>
                <span>扣课 {record.consumedLessons}</span>
                <span>{record.lessonSession.photos.length} 张照片</span>
              </div>
            </Link>
          ))}
          {records.length === 0 ? <MobileEmptyState title="暂无上课记录" /> : null}
        </div>
      </section>
    </>
  );
}

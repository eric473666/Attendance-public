import { ATTENDANCE_LABELS } from "@/lib/attendance";
import { formatDate, formatTime } from "@/lib/date";

type Detail = {
  id: string;
  lessonDate: Date;
  startTime: Date;
  endTime: Date;
  status: "PENDING" | "PENDING_REVIEW" | "SUBMITTED" | "CANCELLED";
  sessionNo?: number;
  submittedAt: Date | null;
  submitIp?: string | null;
  submitUserAgent?: string | null;
  locationDistanceMeters?: number | null;
  locationFlag?: "NOT_PROVIDED" | "NORMAL" | "ABNORMAL";
  note: string | null;
  lesson: { lessonNo: number } | null;
  class: { name: string };
  teacher: { name: string };
  photos: Array<{ id: string; fileUrl: string; fileName: string | null }>;
  modifiedAt: Date | null;
  attendanceRecords: Array<{
    id: string;
    status: "PRESENT" | "LATE" | "LEAVE" | "ABSENT";
    consumedLessons: number;
    note: string | null;
    student: { name: string };
  }>;
};

type AuditLog = {
  id: string;
  note: string | null;
  createdAt: Date;
  userId: string | null;
};

export function AttendanceDetail({ lesson, auditLogs = [] }: { lesson: Detail; auditLogs?: AuditLog[] }) {
  const attendedCount = lesson.attendanceRecords.filter((record) => record.status === "PRESENT" || record.status === "LATE").length;
  const totalCount = lesson.attendanceRecords.length;
  const statusLabel = lesson.status === "SUBMITTED" ? "已提交" : lesson.status === "PENDING_REVIEW" ? "待审核" : "未提交";

  return (
    <>
      <section className="panel detail-summary">
        <div className="detail-summary-head">
          <div>
            <h2>{lesson.lesson ? `第 ${lesson.lesson.lessonNo} 次课 · ${lesson.class.name}` : lesson.class.name}</h2>
            <span>{formatDate(lesson.lessonDate)} · {formatTime(lesson.startTime)}-{formatTime(lesson.endTime)}</span>
          </div>
          <span className={`badge ${lesson.status === "SUBMITTED" ? "ok" : "warn"}`}>{statusLabel}</span>
        </div>
        <div className="detail-grid">
          <div><span>老师</span><strong>{lesson.teacher.name}</strong></div>
          <div><span>课次/场次</span><strong>{lesson.lesson ? `第 ${lesson.lesson.lessonNo} 次课 / 场次 ${lesson.sessionNo ?? 1}` : "-"}</strong></div>
          <div><span>照片</span><strong>{lesson.photos.length} 张</strong></div>
          <div><span>提交时间</span><strong>{lesson.submittedAt?.toLocaleString("zh-CN") ?? "-"}</strong></div>
          <div><span>最后修改</span><strong>{lesson.modifiedAt?.toLocaleString("zh-CN") ?? "-"}</strong></div>
          <div><span>提交 IP</span><strong>{lesson.submitIp ?? "-"}</strong></div>
          <div><span>位置状态</span><strong>{lesson.locationFlag === "ABNORMAL" ? "位置异常" : lesson.locationFlag === "NORMAL" ? "正常" : "未提供"}</strong></div>
          <div><span>距离校区</span><strong>{lesson.locationDistanceMeters ? `${lesson.locationDistanceMeters} 米` : "-"}</strong></div>
          <div><span>到课人数</span><strong>到 {attendedCount}/{totalCount}</strong></div>
          <div><span>备注</span><strong>{lesson.note || "无"}</strong></div>
        </div>
      </section>

      {auditLogs.length > 0 ? (
        <section className="panel">
          <h2>修改历史</h2>
          <div className="audit-log-list">
            {auditLogs.map((log, index) => (
              <article className="audit-log-card" key={log.id}>
                <div>
                  <strong>第 {auditLogs.length - index} 次修改</strong>
                  <span className="subtle">{log.createdAt.toLocaleString("zh-CN")}</span>
                </div>
                <p>{log.note ?? "保存了考勤修改"}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="panel">
        <h2>学生考勤明细</h2>
        <table className="table detail-table">
          <thead><tr><th>学生</th><th>状态</th><th>消耗课时</th><th>备注</th></tr></thead>
          <tbody>
            {lesson.attendanceRecords.map((record) => (
              <tr key={record.id}>
                <td>{record.student.name}</td>
                <td>{ATTENDANCE_LABELS[record.status]}</td>
                <td>{record.consumedLessons}</td>
                <td>{record.note ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="attendance-record-cards">
          {lesson.attendanceRecords.map((record) => (
            <article className="attendance-record-card" key={record.id}>
              <div>
                <strong>{record.student.name}</strong>
                <span className="subtle">{record.note || "无备注"}</span>
              </div>
              <div>
                <span className="badge">{ATTENDANCE_LABELS[record.status]}</span>
                <strong>{record.consumedLessons} 课时</strong>
              </div>
            </article>
          ))}
          {lesson.attendanceRecords.length === 0 ? <div className="empty-card">暂无考勤记录</div> : null}
        </div>
      </section>

      <section className="panel">
        <h2>课堂照片</h2>
        <div className="photos">
          {lesson.photos.map((photo) => <a key={photo.id} href={photo.fileUrl} target="_blank"><img className="photo-thumb" src={photo.fileUrl} alt={photo.fileName ?? "课堂照片"} /></a>)}
          {lesson.photos.length === 0 ? <span className="subtle">暂无照片</span> : null}
        </div>
      </section>
    </>
  );
}

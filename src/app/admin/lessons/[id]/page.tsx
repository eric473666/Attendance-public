import { redirect } from "next/navigation";
import { AttendanceDetail } from "@/components/AttendanceDetail";
import { BackButton } from "@/components/BackButton";
import { getAttendanceAuditLogs, getLessonDetail } from "@/lib/lessons";

export default async function AdminLessonDetailPage({ params }: { params: { id: string } }) {
  const lesson = await getLessonDetail(params.id);
  if (!lesson) redirect("/admin/today");
  const auditLogs = await getAttendanceAuditLogs(lesson.id);
  return <><div className="page-title"><div className="page-title-main"><BackButton /><h1>考勤详情</h1></div><a className="btn" href={`/teacher/lessons/${lesson.id}/attendance`}>修改考勤</a></div><AttendanceDetail lesson={lesson} auditLogs={auditLogs} /></>;
}

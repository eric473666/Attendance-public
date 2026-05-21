import { redirect } from "next/navigation";
import { AttendanceDetail } from "@/components/AttendanceDetail";
import { BackButton } from "@/components/BackButton";
import { requireUser } from "@/lib/auth";
import { getLessonDetail } from "@/lib/lessons";

export default async function TeacherLessonDetailPage({ params }: { params: { id: string } }) {
  const user = await requireUser();
  const lesson = await getLessonDetail(params.id);
  if (!lesson || (user.role === "TEACHER" && lesson.teacherId !== user.teacherId)) redirect("/teacher/today");
  return <><div className="page-title"><div className="page-title-main"><BackButton /><h1>考勤详情</h1></div></div><AttendanceDetail lesson={lesson} /></>;
}

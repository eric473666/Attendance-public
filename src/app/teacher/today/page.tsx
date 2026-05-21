import { redirect } from "next/navigation";
import { LessonTable } from "@/components/LessonTable";
import { requireUser } from "@/lib/auth";
import { getTodayLessonsForTeacher } from "@/lib/lessons";

export default async function TeacherTodayPage() {
  const user = await requireUser();
  if (!user.teacherId) redirect("/login");
  const lessons = await getTodayLessonsForTeacher(user.teacherId);
  return (
    <>
      <div className="page-title"><h1>今日考勤</h1><a className="btn secondary" href="/teacher/change-requests">临时加课/调课申请</a></div>
      <section className="panel"><LessonTable lessons={lessons} role="TEACHER" /></section>
    </>
  );
}

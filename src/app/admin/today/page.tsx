import { AdminScheduleFilter } from "@/components/AdminScheduleFilter";
import { TodayScheduleBoard } from "@/components/TodayScheduleBoard";
import { getTodayLessonsForAdmin } from "@/lib/lessons";
import { prisma } from "@/lib/prisma";

export default async function AdminTodayPage({ searchParams }: { searchParams: { view?: string; classroom?: string; teacher?: string } }) {
  const view = searchParams.view === "teacher" ? "teacher" : "classroom";
  const lessons = await getTodayLessonsForAdmin();
  const [classrooms, teachers] = await Promise.all([
    prisma.classroom.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.teacher.findMany({ where: { status: "ACTIVE", isActive: true }, orderBy: { createdAt: "asc" } }),
  ]);
  const filteredLessons = lessons.filter((lesson) => {
    if (view === "classroom" && searchParams.classroom) return lesson.classroomId === searchParams.classroom;
    if (view === "teacher" && searchParams.teacher) return lesson.teacherId === searchParams.teacher;
    return true;
  });
  const groups = view === "classroom"
    ? classrooms.filter((classroom) => !searchParams.classroom || classroom.id === searchParams.classroom)
    : teachers.filter((teacher) => !searchParams.teacher || teacher.id === searchParams.teacher);

  return (
    <>
      <div className="page-title"><h1>今日课程</h1></div>
      <section className="panel">
        <AdminScheduleFilter view={view} classroom={searchParams.classroom} teacher={searchParams.teacher} classrooms={classrooms} teachers={teachers} />
      </section>
      <TodayScheduleBoard groups={groups} lessons={filteredLessons} groupBy={view} detailBasePath="/admin/lessons" />
    </>
  );
}

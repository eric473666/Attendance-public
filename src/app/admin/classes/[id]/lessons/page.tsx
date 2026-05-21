import Link from "next/link";
import { redirect } from "next/navigation";

import { BackButton } from "@/components/BackButton";
import { formatDate, formatTime } from "@/lib/date";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminClassLessonsPage({ params }: { params: { id: string } }) {
  const klass = await prisma.teachingClass.findUnique({
    where: { id: params.id },
    include: {
      teacher: true,
      lessonPlans: {
        include: {
          defaultTeacher: true,
          defaultClassroom: true,
          sessions: {
            include: { teacher: true, classroom: true },
            orderBy: [{ sessionNo: "asc" }, { startTime: "asc" }],
          },
        },
        orderBy: { lessonNo: "asc" },
      },
    },
  });
  if (!klass) redirect("/admin/classes");

  return (
    <>
      <div className="page-title">
        <div className="page-title-main">
          <BackButton />
          <h1>{klass.name} 课次列表</h1>
        </div>
        <span className="subtle">总课次 {klass.totalLessons ?? klass.lessonPlans.length}</span>
      </div>

      <section className="panel">
        <table className="table admin-table">
          <thead>
            <tr>
              <th>课次</th>
              <th>计划日期</th>
              <th>默认老师</th>
              <th>默认教室</th>
              <th>场次</th>
            </tr>
          </thead>
          <tbody>
            {klass.lessonPlans.map((lesson) => (
              <tr key={lesson.id}>
                <td>第 {lesson.lessonNo} 次课</td>
                <td>{lesson.plannedDate ? formatDate(lesson.plannedDate) : "-"}</td>
                <td>{lesson.defaultTeacher?.name ?? klass.teacher?.name ?? "-"}</td>
                <td>{lesson.defaultClassroom?.name ?? "-"}</td>
                <td>
                  {lesson.sessions.length > 0
                    ? lesson.sessions.map((session) => (
                        <div key={session.id}>
                          <Link className="table-link-btn" href={`/admin/lessons/${session.id}`}>
                            场次 {session.sessionNo} · {formatDate(session.lessonDate)} {formatTime(session.startTime)}-{formatTime(session.endTime)}
                          </Link>
                        </div>
                      ))
                    : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {klass.lessonPlans.length === 0 ? <div className="empty-card">暂无课次，请先设置总课次并创建课程表。</div> : null}
      </section>
    </>
  );
}

import { LessonChangeRequestType, Prisma } from "@prisma/client";

import { requireTeacherSessionAccess, requireApiTeacher } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

const requestTypes = new Set<LessonChangeRequestType>([
  "RESCHEDULE",
  "EXTRA_LESSON",
  "MAKEUP_SESSION",
  "SPLIT_SESSION",
  "CANCEL_SESSION",
]);

export async function POST(request: Request) {
  const auth = await requireApiTeacher();
  if ("response" in auth) return auth.response;

  const form = await request.formData();
  const type = String(form.get("type") ?? "") as LessonChangeRequestType;
  if (!requestTypes.has(type)) return redirectTo("/teacher/change-requests?error=type");

  const lessonSessionId = String(form.get("lessonSessionId") ?? "") || null;
  const classId = String(form.get("classId") ?? "") || null;
  const payload = {
    classId: classId ?? undefined,
    lessonSessionId: lessonSessionId ?? undefined,
    date: String(form.get("date") ?? "") || undefined,
    startTime: String(form.get("startTime") ?? "") || undefined,
    endTime: String(form.get("endTime") ?? "") || undefined,
    teacherId: auth.user.teacherId,
    classroomId: String(form.get("classroomId") ?? "") || null,
    note: String(form.get("note") ?? "") || undefined,
  };
  const payloadJson = Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined)) as Prisma.InputJsonObject;

  let target:
    | {
        classId: string;
        lessonId: string | null;
        teacherId: string;
      }
    | null = null;

  if (lessonSessionId) {
    const canAccess = await requireTeacherSessionAccess(lessonSessionId, auth.user);
    if (!canAccess) return redirectTo("/teacher/change-requests?error=forbidden");
    target = await prisma.lessonSession.findUnique({
      where: { id: lessonSessionId },
      select: { classId: true, lessonId: true, teacherId: true },
    });
  }

  if (type === "EXTRA_LESSON") {
    if (!classId) return redirectTo("/teacher/change-requests?error=class");
    const klass = await prisma.teachingClass.findFirst({
      where: { id: classId, teacherId: auth.user.teacherId, status: "ACTIVE", isActive: true },
      select: { id: true },
    });
    if (!klass) return redirectTo("/teacher/change-requests?error=forbidden");
  } else if (!target) {
    return redirectTo("/teacher/change-requests?error=session");
  }

  await prisma.lessonChangeRequest.create({
    data: {
      type,
      classId: classId ?? target?.classId ?? null,
      lessonId: target?.lessonId ?? null,
      lessonSessionId,
      requestedById: auth.user.id,
      reason: String(form.get("reason") ?? "") || null,
      requestNote: String(form.get("note") ?? "") || null,
      payloadJson,
    },
  });

  return redirectTo("/teacher/change-requests?created=1");
}

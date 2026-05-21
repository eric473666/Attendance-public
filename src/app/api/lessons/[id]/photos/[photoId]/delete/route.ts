import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { getLessonDetail } from "@/lib/lessons";
import { prisma } from "@/lib/prisma";
import { deleteAttendancePhotoDiskFiles } from "@/lib/upload";

function wantsJson(request: Request) {
  return request.headers.get("accept")?.includes("application/json");
}

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request, { params }: { params: { id: string; photoId: string } }) {
  const user = await requireUser();
  const asJson = wantsJson(request);
  const referer = request.headers.get("referer") ?? "";
  const attendancePath = referer.includes("/teacher/app/")
    ? `/teacher/app/lessons/${params.id}/attendance`
    : `/teacher/lessons/${params.id}/attendance`;
  const lesson = await getLessonDetail(params.id);

  if (!lesson) return asJson ? jsonError("课程不存在", 404) : redirectTo("/teacher/today");
  if (user.role === "TEACHER" && lesson.teacherId !== user.teacherId) {
    return asJson ? jsonError("无权删除这节课的照片", 403) : redirectTo("/teacher/today");
  }
  if (user.role === "TEACHER" && lesson.status === "SUBMITTED") {
    return asJson ? jsonError("考勤提交后老师不能删除照片", 403) : redirectTo(`${attendancePath}?error=${encodeURIComponent("考勤提交后老师不能删除照片")}`);
  }

  const photo = await prisma.attendancePhoto.findFirst({
    where: { id: params.photoId, lessonSessionId: lesson.id },
    select: { id: true, fileUrl: true },
  });
  if (!photo) return asJson ? jsonError("照片不存在", 404) : redirectTo(`${attendancePath}?error=${encodeURIComponent("照片不存在")}`);

  await prisma.attendancePhoto.delete({ where: { id: photo.id } });
  await deleteAttendancePhotoDiskFiles([photo]);

  if (asJson) return NextResponse.json({ ok: true, photoId: photo.id });
  return redirectTo(attendancePath);
}

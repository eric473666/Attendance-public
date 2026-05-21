import { NextResponse } from "next/server";

import { requireUser } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { getLessonDetail } from "@/lib/lessons";
import { deleteAttendancePhotoFiles, saveAttendancePhoto } from "@/lib/upload";

function wantsJson(request: Request) {
  return request.headers.get("accept")?.includes("application/json");
}

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const user = await requireUser();
  const asJson = wantsJson(request);
  const referer = request.headers.get("referer") ?? "";
  const attendancePath = referer.includes("/teacher/app/")
    ? `/teacher/app/lessons/${params.id}/attendance`
    : `/teacher/lessons/${params.id}/attendance`;
  const lesson = await getLessonDetail(params.id);

  if (!lesson) return asJson ? jsonError("课程不存在", 404) : redirectTo("/teacher/today");
  if (user.role === "TEACHER" && lesson.teacherId !== user.teacherId) {
    return asJson ? jsonError("无权上传这节课的照片", 403) : redirectTo("/teacher/today");
  }
  if (user.role === "TEACHER" && lesson.status === "SUBMITTED") {
    return asJson ? jsonError("提交后老师不能再上传照片", 403) : redirectTo(`${attendancePath}?error=${encodeURIComponent("提交后老师不能再上传照片")}`);
  }

  const form = await request.formData();
  const files = form.getAll("photos").filter((item): item is File => item instanceof File && item.size > 0);
  if (files.length === 0) {
    return asJson ? jsonError("请先选择照片") : redirectTo(`${attendancePath}?error=${encodeURIComponent("请先选择照片")}`);
  }
  if (lesson.photos.length + files.length > 4) {
    return asJson ? jsonError("每节课最多上传 4 张课堂照片") : redirectTo(`${attendancePath}?error=${encodeURIComponent("每节课最多上传 4 张课堂照片")}`);
  }

  const savedPhotos: Array<{ id: string; fileUrl: string; fileName: string | null }> = [];
  try {
    for (const file of files) {
      const photo = await saveAttendancePhoto(file, lesson.id, user.id);
      savedPhotos.push({ id: photo.id, fileUrl: photo.fileUrl, fileName: photo.fileName });
    }
  } catch (error) {
    await deleteAttendancePhotoFiles(savedPhotos);
    const message = error instanceof Error ? error.message : "照片上传失败";
    return asJson ? jsonError(message) : redirectTo(`${attendancePath}?error=${encodeURIComponent(message)}`);
  }

  if (asJson) return NextResponse.json({ photos: savedPhotos });
  return redirectTo(attendancePath);
}

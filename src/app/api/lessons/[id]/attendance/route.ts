import { requireUser } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { getLessonDetail, submitAttendance } from "@/lib/lessons";
import { deleteAttendancePhotoFiles, saveAttendancePhoto } from "@/lib/upload";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const user = await requireUser();
  const form = await request.formData();
  const lesson = await getLessonDetail(params.id);
  if (!lesson) return redirectTo("/teacher/today");
  if (user.role === "TEACHER" && lesson.teacherId !== user.teacherId) return redirectTo("/teacher/today");

  const files = form.getAll("photos").filter((item): item is File => item instanceof File && item.size > 0);
  if (lesson.photos.length + files.length < 1) {
    return redirectTo(`/teacher/lessons/${params.id}/attendance?error=${encodeURIComponent("每节课至少需要 1 张课堂照片")}`);
  }
  if (lesson.photos.length + files.length > 4) {
    return redirectTo(`/teacher/lessons/${params.id}/attendance?error=${encodeURIComponent("每节课最多上传 4 张课堂照片")}`);
  }

  const studentIds = form.getAll("studentId").map(String);
  const records = studentIds.map((studentId) => ({
    studentId,
    status: String(form.get(`status-${studentId}`)) as "PRESENT" | "LATE" | "LEAVE" | "ABSENT",
    note: String(form.get(`note-${studentId}`) ?? "") || undefined,
  }));

  const savedPhotos: Array<{ id: string; fileUrl: string }> = [];
  try {
    for (const file of files) {
      const photo = await saveAttendancePhoto(file, params.id, user.id);
      savedPhotos.push({ id: photo.id, fileUrl: photo.fileUrl });
    }
    await submitAttendance({
      lessonSessionId: params.id,
      records,
      note: String(form.get("note") ?? "") || undefined,
      currentUser: user,
      submissionMeta: {
        ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip"),
        userAgent: request.headers.get("user-agent"),
        latitude: Number(form.get("latitude")) || null,
        longitude: Number(form.get("longitude")) || null,
      },
    });
  } catch (error) {
    await deleteAttendancePhotoFiles(savedPhotos);
    const message = error instanceof Error ? error.message : "提交失败";
    return redirectTo(`/teacher/lessons/${params.id}/attendance?error=${encodeURIComponent(message)}`);
  }
  return redirectTo(`${user.role === "ADMIN" ? "/admin" : "/teacher"}/lessons/${params.id}`);
}

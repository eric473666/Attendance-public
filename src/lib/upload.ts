import { randomUUID } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";

import { prisma } from "@/lib/prisma";

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxFileSize = 10 * 1024 * 1024;

export function compressAttendanceImage(file: File): File {
  return file;
}

export function validateAttendancePhoto(file: File) {
  if (!allowedMimeTypes.has(file.type)) throw new Error("仅支持 JPG、PNG、WEBP 图片");
  if (file.size > maxFileSize) throw new Error("单张图片不能超过 10MB");
}

export async function saveAttendancePhoto(file: File, lessonSessionId: string, uploadedBy?: string) {
  validateAttendancePhoto(file);
  const count = await prisma.attendancePhoto.count({ where: { lessonSessionId } });
  if (count >= 4) throw new Error("每节课最多上传 4 张照片");

  const optimized = compressAttendanceImage(file);
  const uploadDir = path.join(process.cwd(), "public", "uploads", "attendance", lessonSessionId);
  await mkdir(uploadDir, { recursive: true });

  const extension = optimized.type === "image/png" ? "png" : optimized.type === "image/webp" ? "webp" : "jpg";
  const storageName = `${randomUUID()}.${extension}`;
  await writeFile(path.join(uploadDir, storageName), Buffer.from(await optimized.arrayBuffer()));

  return prisma.attendancePhoto.create({
    data: {
      lessonSessionId,
      uploadedBy,
      fileUrl: `/uploads/attendance/${lessonSessionId}/${storageName}`,
      fileName: optimized.name,
      fileSize: optimized.size,
      mimeType: optimized.type,
      sortOrder: count,
    },
  });
}

export async function deleteAttendancePhotoFiles(photos: Array<{ id: string; fileUrl: string }>) {
  if (photos.length === 0) return;
  await prisma.attendancePhoto.deleteMany({ where: { id: { in: photos.map((photo) => photo.id) } } });
  await deleteAttendancePhotoDiskFiles(photos);
}

export async function deleteAttendancePhotoDiskFiles(photos: Array<{ fileUrl: string }>) {
  await Promise.all(
    photos.map(async (photo) => {
      const relativePath = photo.fileUrl.replace(/^\/+/, "");
      const filePath = path.join(process.cwd(), "public", relativePath.replace(/\//g, path.sep));
      try {
        await unlink(filePath);
      } catch {
        // File cleanup is best-effort after database rollback compensation.
      }
    }),
  );
}

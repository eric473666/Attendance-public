import { hashPassword, requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  await requireAdmin();
  const teacher = await prisma.teacher.findUnique({ where: { id: params.id } });
  if (teacher?.userId) {
    await prisma.user.update({
      where: { id: teacher.userId },
      data: { passwordHash: await hashPassword("local-teacher-password") },
    });
  }
  return redirectTo("/admin/teachers");
}

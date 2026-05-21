import { requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  await requireAdmin();
  const teacher = await prisma.teacher.findUnique({ where: { id: params.id } });
  if (teacher) {
    const archived = teacher.status === "ACTIVE";
    await prisma.teacher.update({
      where: { id: teacher.id },
      data: { status: archived ? "ARCHIVED" : "ACTIVE", archivedAt: archived ? new Date() : null, isActive: !archived },
    });
    if (teacher.userId) {
      await prisma.user.update({ where: { id: teacher.userId }, data: { isActive: !archived } });
    }
  }
  return redirectTo("/admin/teachers");
}

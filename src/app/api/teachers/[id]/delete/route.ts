import { requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  await requireAdmin();
  const teacher = await prisma.teacher.findUnique({ where: { id: params.id } });
  if (teacher) {
    await prisma.teacher.update({
      where: { id: teacher.id },
      data: { status: "ARCHIVED", archivedAt: new Date(), isActive: false },
    });
    if (teacher.userId) await prisma.user.update({ where: { id: teacher.userId }, data: { isActive: false } });
  }
  return redirectTo("/admin/teachers");
}

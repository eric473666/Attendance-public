import { requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  await requireAdmin();
  const item = await prisma.teachingClass.findUnique({ where: { id: params.id } });
  if (item) {
    const archived = item.status === "ACTIVE";
    await prisma.teachingClass.update({
      where: { id: item.id },
      data: { status: archived ? "ARCHIVED" : "ACTIVE", archivedAt: archived ? new Date() : null, isActive: !archived },
    });
  }
  return redirectTo("/admin/classes");
}

import { requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  await requireAdmin();
  const student = await prisma.student.findUnique({ where: { id: params.id } });
  if (student) {
    const archived = student.status === "ACTIVE";
    await prisma.student.update({
      where: { id: student.id },
      data: { status: archived ? "ARCHIVED" : "ACTIVE", archivedAt: archived ? new Date() : null },
    });
  }
  return redirectTo("/admin/students");
}

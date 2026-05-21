import { requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  await requireAdmin();
  await prisma.student.updateMany({
    where: { id: params.id, status: "ACTIVE" },
    data: { status: "ARCHIVED", archivedAt: new Date() },
  });
  return redirectTo("/admin/students");
}

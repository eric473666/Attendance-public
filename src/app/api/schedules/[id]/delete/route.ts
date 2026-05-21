import { requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  await requireAdmin();
  await prisma.$transaction(async (tx) => {
    await tx.lessonSession.updateMany({ where: { scheduleId: params.id }, data: { scheduleId: null } });
    await tx.courseSchedule.delete({ where: { id: params.id } });
  });
  return redirectTo("/admin/schedules");
}

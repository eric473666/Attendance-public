import { requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  await requireAdmin();
  const schedule = await prisma.courseSchedule.findUnique({ where: { id: params.id } });
  if (schedule) {
    await prisma.courseSchedule.update({ where: { id: schedule.id }, data: { isActive: !schedule.isActive } });
  }
  return redirectTo("/admin/schedules");
}

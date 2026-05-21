import { requireApiAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { createManualAdjustment } from "@/lib/lesson-billing";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;
  const form = await request.formData();
  const quantity = Number(form.get("quantity") ?? 0);
  if (!Number.isFinite(quantity) || quantity === 0) return redirectTo(`/admin/students/${params.id}?error=adjustment`);

  await prisma.$transaction((tx) =>
    createManualAdjustment(tx, {
      studentId: params.id,
      quantity,
      reason: String(form.get("reason") ?? "") || null,
      operatorId: auth.user.id,
    }),
  );

  return redirectTo(`/admin/students/${params.id}`);
}

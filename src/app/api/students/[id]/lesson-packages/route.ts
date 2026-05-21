import { requireApiAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { createLessonPackage, createOpeningBalancePackage } from "@/lib/lesson-billing";
import { prisma } from "@/lib/prisma";

function numberValue(form: FormData, key: string) {
  const value = Number(form.get(key) ?? 0);
  return Number.isFinite(value) ? value : 0;
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;
  const form = await request.formData();
  const mode = String(form.get("mode") ?? "normal");
  const classId = String(form.get("classId") ?? "") || null;
  const subjectTag = String(form.get("subjectTag") ?? "") || null;
  const note = String(form.get("note") ?? "") || null;

  await prisma.$transaction(async (tx) => {
    if (mode === "opening") {
      await createOpeningBalancePackage(tx, {
        studentId: params.id,
        classId,
        subjectTag,
        originalPurchasedLessons: numberValue(form, "originalPurchasedLessons"),
        amountPaid: numberValue(form, "amountPaid"),
        preSystemConsumedLessons: numberValue(form, "preSystemConsumedLessons"),
        currentRemainingLessons: numberValue(form, "currentRemainingLessons"),
        note,
        createdById: auth.user.id,
      });
      return;
    }

    await createLessonPackage(tx, {
      studentId: params.id,
      classId,
      subjectTag,
      purchasedLessons: numberValue(form, "purchasedLessons"),
      giftedLessons: numberValue(form, "giftedLessons"),
      amountPaid: numberValue(form, "amountPaid"),
      validUntil: form.get("validUntil") ? new Date(String(form.get("validUntil"))) : null,
      note,
      createdById: auth.user.id,
    });
  });

  return redirectTo(`/admin/students/${params.id}`);
}

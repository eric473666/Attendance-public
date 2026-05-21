import type { AttendanceStatus, LessonConsumptionLedgerType, Prisma } from "@prisma/client";

import { getConsumedLessonsByStatus } from "@/lib/attendance";

export function shouldConsumeLessons(status: AttendanceStatus) {
  return getConsumedLessonsByStatus(status);
}

export function calculateUnitPrice(amountPaid: number, purchasedLessons: number) {
  return purchasedLessons > 0 ? Number((amountPaid / purchasedLessons).toFixed(2)) : 0;
}

export async function consumeStudentLessonsFIFO(
  tx: Prisma.TransactionClient,
  input: {
    studentId: string;
    lessonSessionId: string;
    quantity: number;
    operatorId?: string | null;
    reason?: string;
  },
) {
  await refundSessionConsumption(tx, input.lessonSessionId, input.studentId);

  if (input.quantity <= 0) {
    await tx.lessonConsumptionLedger.create({
      data: {
        studentId: input.studentId,
        lessonSessionId: input.lessonSessionId,
        quantity: 0,
        type: "TRIAL",
        reason: input.reason ?? "试听或无需扣课",
        operatorId: input.operatorId ?? null,
      },
    });
    return;
  }

  let remaining = input.quantity;
  const packages = await tx.lessonPackage.findMany({
    where: { studentId: input.studentId, remainingLessons: { gt: 0 } },
    orderBy: [{ validUntil: "asc" }, { createdAt: "asc" }],
  });

  for (const item of packages) {
    if (remaining <= 0) break;
    const used = Math.min(item.remainingLessons, remaining);
    await tx.lessonPackage.update({
      where: { id: item.id },
      data: { remainingLessons: { decrement: used } },
    });
    await tx.lessonConsumptionLedger.create({
      data: {
        studentId: input.studentId,
        lessonSessionId: input.lessonSessionId,
        packageId: item.id,
        quantity: used,
        type: "CONSUME",
        reason: input.reason ?? "考勤扣课",
        operatorId: input.operatorId ?? null,
      },
    });
    remaining = Number((remaining - used).toFixed(2));
  }

  if (remaining > 0) {
    await tx.lessonConsumptionLedger.create({
      data: {
        studentId: input.studentId,
        lessonSessionId: input.lessonSessionId,
        quantity: remaining,
        type: "UNALLOCATED_CONSUME",
        reason: input.reason ?? "余额不足，未关联购买批次",
        operatorId: input.operatorId ?? null,
      },
    });
  }
}

export async function refundSessionConsumption(tx: Prisma.TransactionClient, lessonSessionId: string, studentId?: string) {
  const ledgers = await tx.lessonConsumptionLedger.findMany({
    where: {
      lessonSessionId,
      ...(studentId ? { studentId } : {}),
      type: { in: ["CONSUME", "TRIAL", "UNALLOCATED_CONSUME"] },
    },
  });

  for (const ledger of ledgers) {
    if (ledger.packageId && ledger.quantity > 0) {
      await tx.lessonPackage.update({
        where: { id: ledger.packageId },
        data: { remainingLessons: { increment: ledger.quantity } },
      });
    }
  }

  if (ledgers.length > 0) {
    await tx.lessonConsumptionLedger.deleteMany({ where: { id: { in: ledgers.map((ledger) => ledger.id) } } });
  }
}

export async function createLessonPackage(
  tx: Prisma.TransactionClient,
  input: {
    studentId: string;
    classId?: string | null;
    subjectTag?: string | null;
    purchasedLessons: number;
    giftedLessons?: number;
    amountPaid?: number;
    validUntil?: Date | null;
    note?: string | null;
    createdById?: string | null;
  },
) {
  const giftedLessons = input.giftedLessons ?? 0;
  const amountPaid = input.amountPaid ?? 0;
  const totalLessons = input.purchasedLessons + giftedLessons;
  return tx.lessonPackage.create({
    data: {
      studentId: input.studentId,
      classId: input.classId ?? null,
      subjectTag: input.subjectTag ?? null,
      purchasedLessons: input.purchasedLessons,
      giftedLessons,
      totalLessons,
      amountPaid,
      unitPrice: calculateUnitPrice(amountPaid, input.purchasedLessons),
      remainingLessons: totalLessons,
      validUntil: input.validUntil ?? null,
      note: input.note ?? null,
      createdById: input.createdById ?? null,
    },
  });
}

export async function createOpeningBalancePackage(
  tx: Prisma.TransactionClient,
  input: {
    studentId: string;
    classId?: string | null;
    subjectTag?: string | null;
    originalPurchasedLessons: number;
    amountPaid: number;
    preSystemConsumedLessons: number;
    currentRemainingLessons: number;
    note?: string | null;
    createdById?: string | null;
  },
) {
  const totalLessons = input.preSystemConsumedLessons + input.currentRemainingLessons;
  const lessonPackage = await tx.lessonPackage.create({
    data: {
      studentId: input.studentId,
      classId: input.classId ?? null,
      subjectTag: input.subjectTag ?? null,
      purchasedLessons: input.originalPurchasedLessons,
      giftedLessons: Math.max(totalLessons - input.originalPurchasedLessons, 0),
      totalLessons,
      amountPaid: input.amountPaid,
      unitPrice: calculateUnitPrice(input.amountPaid, input.originalPurchasedLessons),
      remainingLessons: input.currentRemainingLessons,
      sourceType: "OPENING_BALANCE",
      originalPurchasedLessons: input.originalPurchasedLessons,
      preSystemConsumedLessons: input.preSystemConsumedLessons,
      note: input.note ?? null,
      createdById: input.createdById ?? null,
    },
  });
  if (input.preSystemConsumedLessons > 0) {
    await tx.lessonConsumptionLedger.create({
      data: {
        studentId: input.studentId,
        packageId: lessonPackage.id,
        quantity: input.preSystemConsumedLessons,
        type: "OPENING_CONSUME",
        reason: "系统上线前历史汇总消耗",
        operatorId: input.createdById ?? null,
      },
    });
  }
  return lessonPackage;
}

export async function createManualAdjustment(
  tx: Prisma.TransactionClient,
  input: {
    studentId: string;
    quantity: number;
    reason?: string | null;
    operatorId?: string | null;
  },
) {
  await tx.lessonConsumptionLedger.create({
    data: {
      studentId: input.studentId,
      quantity: input.quantity,
      type: "MANUAL_ADJUST",
      reason: input.reason ?? "管理员手动调整",
      operatorId: input.operatorId ?? null,
    },
  });

  if (input.quantity > 0) {
    await tx.lessonPackage.create({
      data: {
        studentId: input.studentId,
        purchasedLessons: 0,
        giftedLessons: input.quantity,
        totalLessons: input.quantity,
        amountPaid: 0,
        unitPrice: 0,
        remainingLessons: input.quantity,
        sourceType: "GIFT",
        note: input.reason ?? "管理员手动增加课时",
        createdById: input.operatorId ?? null,
      },
    });
  }
}

export function ledgerTypeLabel(type: LessonConsumptionLedgerType) {
  const labels: Record<LessonConsumptionLedgerType, string> = {
    CONSUME: "考勤扣课",
    TRIAL: "试听/零扣课",
    OPENING_CONSUME: "期初历史消耗",
    MANUAL_ADJUST: "手动调整",
    UNALLOCATED_CONSUME: "未关联批次扣课",
  };
  return labels[type];
}

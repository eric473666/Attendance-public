import * as XLSX from "xlsx";

import { requireAdmin } from "@/lib/auth";
import { currentMonthValue, getMonthRange } from "@/lib/date";
import { ledgerTypeLabel } from "@/lib/lesson-billing";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  await requireAdmin();
  const url = new URL(request.url);
  const month = url.searchParams.get("month") ?? currentMonthValue();
  const { start, end } = getMonthRange(month);
  const ledgers = await prisma.lessonConsumptionLedger.findMany({
    where: { createdAt: { gte: start, lt: end } },
    include: { student: true, package: true, lessonSession: { include: { class: true } }, operator: true },
    orderBy: { createdAt: "desc" },
  });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(ledgers.map((item) => ({
      时间: item.createdAt.toLocaleString("zh-CN"),
      学生: item.student.name,
      类型: ledgerTypeLabel(item.type),
      数量: item.quantity,
      课程场次: item.lessonSession ? `${item.lessonSession.class.name} ${item.lessonSession.lessonDate.toLocaleDateString("zh-CN")}` : "",
      批次剩余: item.package?.remainingLessons ?? "",
      原因: item.reason ?? "",
      操作人: item.operator?.name ?? "",
    }))),
    "课消流水",
  );
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="lesson-billing-${month}.xlsx"`,
    },
  });
}

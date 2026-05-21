import { requireAdmin } from "@/lib/auth";
import { currentMonthValue } from "@/lib/date";
import { exportMonthlyReportToExcel } from "@/lib/reports";

export async function GET(request: Request) {
  await requireAdmin();
  const url = new URL(request.url);
  const month = url.searchParams.get("month") ?? currentMonthValue();
  const buffer = await exportMonthlyReportToExcel(month);
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="monthly-attendance-${month}.xlsx"`,
    },
  });
}

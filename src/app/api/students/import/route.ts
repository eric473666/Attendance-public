import { requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { parseStudentImportText } from "@/lib/student-import";

export async function POST(request: Request) {
  await requireAdmin();
  const form = await request.formData();
  const importText = String(form.get("importText") ?? "");
  const rows = parseStudentImportText(importText);

  if (rows.length > 0) {
    await prisma.student.createMany({
      data: rows,
    });
  }

  return redirectTo(`/admin/students?imported=${rows.length}`);
}

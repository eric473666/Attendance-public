import { requireApiAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;
  const form = await request.formData();
  await prisma.classroom.update({
    where: { id: params.id },
    data: { campusId: String(form.get("campusId") ?? "") || null },
  });
  return redirectTo("/admin/settings");
}

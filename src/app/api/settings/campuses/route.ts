import { requireApiAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;
  const form = await request.formData();
  const name = String(form.get("name") ?? "").trim();
  if (!name) return redirectTo("/admin/settings?error=campus");
  await prisma.campus.create({
    data: {
      name,
      latitude: Number(form.get("latitude")) || null,
      longitude: Number(form.get("longitude")) || null,
      allowedRadiusMeters: Number(form.get("allowedRadiusMeters")) || 500,
      note: String(form.get("note") ?? "") || null,
    },
  });
  return redirectTo("/admin/settings");
}

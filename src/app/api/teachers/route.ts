import { hashPassword, requireAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  await requireAdmin();
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const username = String(form.get("username") ?? "").trim();
  const phone = String(form.get("phone") ?? "") || null;
  const note = String(form.get("note") ?? "") || null;
  const password = String(form.get("password") ?? "").trim();

  if (!name) return redirectTo("/admin/teachers?error=name");

  if (id) {
    const teacher = await prisma.teacher.findUnique({ where: { id } });
    if (!teacher?.userId || !username) return redirectTo("/admin/teachers?error=required");
    const exists = await prisma.user.findUnique({ where: { username } });
    if (exists && exists.id !== teacher.userId) return redirectTo(`/admin/teachers?edit=${id}&error=username`);
    await prisma.teacher.update({ where: { id }, data: { name, phone, note } });
    await prisma.user.update({
      where: { id: teacher.userId },
      data: {
        name,
        username,
        ...(password ? { passwordHash: await hashPassword(password) } : {}),
      },
    });
  } else {
    if (!username || !password) return redirectTo("/admin/teachers?error=required");
    const exists = await prisma.user.findUnique({ where: { username } });
    if (exists) return redirectTo("/admin/teachers?error=username");
    const user = await prisma.user.create({
      data: {
        username,
        passwordHash: await hashPassword(password),
        name,
        role: "TEACHER",
      },
    });
    await prisma.teacher.create({ data: { userId: user.id, name, phone, note } });
  }
  return redirectTo("/admin/teachers");
}

import { createSession, roleHomePath, verifyPassword } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const form = await request.formData();
  const username = String(form.get("username") ?? "");
  const password = String(form.get("password") ?? "");
  const user = await prisma.user.findUnique({ where: { username }, include: { teacher: true } });
  if (!user || !user.isActive || !(await verifyPassword(password, user.passwordHash))) {
    return redirectTo("/login?error=1");
  }
  await createSession(user.id);
  return redirectTo(roleHomePath(user.role));
}

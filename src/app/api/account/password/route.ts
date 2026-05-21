import { hashPassword, requireUser, roleHomePath, verifyPassword } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

function redirectBack(request: Request, role: "ADMIN" | "TEACHER" | "PARENT", result: "passwordSaved=1" | "passwordError=1") {
  const referer = request.headers.get("referer") ?? "";
  const fallback = role === "TEACHER" ? "/teacher/app/me" : role === "PARENT" ? "/parent/app/me" : roleHomePath(role);
  const path = referer.includes("/teacher/app/me") ? "/teacher/app/me" : referer.includes("/parent/app/me") ? "/parent/app/me" : fallback;
  return `${path}?${result}#change-password`;
}

export async function POST(request: Request) {
  const user = await requireUser();
  const form = await request.formData();
  const currentPassword = String(form.get("currentPassword") ?? "");
  const newPassword = String(form.get("newPassword") ?? "");
  const confirmPassword = String(form.get("confirmPassword") ?? "");

  if (!currentPassword || newPassword.length < 6 || newPassword !== confirmPassword) {
    return redirectTo(redirectBack(request, user.role, "passwordError=1"));
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  if (!dbUser || !(await verifyPassword(currentPassword, dbUser.passwordHash))) {
    return redirectTo(redirectBack(request, user.role, "passwordError=1"));
  }

  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(newPassword) } });
  return redirectTo(redirectBack(request, user.role, "passwordSaved=1"));
}


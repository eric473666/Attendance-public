import { hashPassword } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { prisma } from "@/lib/prisma";

function parentRedirectPath(studentId: string, request: Request, result: "parentSaved=1" | "parentError=1" | "parentError=role" | "parentError=conflict") {
  const referer = request.headers.get("referer") ?? "";
  const base = referer.includes(`/admin/students/${studentId}/edit`) ? `/admin/students/${studentId}/edit` : `/admin/students/${studentId}`;
  return `${base}?${result}#parent-account`;
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const form = await request.formData();
  const parentId = String(form.get("parentId") ?? "").trim();
  const username = String(form.get("username") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  const password = String(form.get("password") ?? "").trim();

  if (!username || !name) return redirectTo(parentRedirectPath(params.id, request, "parentError=1"));

  const student = await prisma.student.findUnique({ where: { id: params.id }, select: { id: true } });
  if (!student) return redirectTo("/admin/students");

  if (parentId) {
    const link = await prisma.parentStudent.findUnique({
      where: { parentId_studentId: { parentId, studentId: student.id } },
      include: { parent: true },
    });
    if (!link || link.parent.role !== "PARENT") return redirectTo(parentRedirectPath(params.id, request, "parentError=role"));

    const usernameOwner = await prisma.user.findUnique({ where: { username } });
    if (usernameOwner && usernameOwner.id !== parentId) {
      return redirectTo(parentRedirectPath(params.id, request, usernameOwner.role === "PARENT" ? "parentError=conflict" : "parentError=role"));
    }

    const passwordHash = password ? await hashPassword(password) : undefined;
    await prisma.user.update({
      where: { id: parentId },
      data: { username, name, isActive: true, ...(passwordHash ? { passwordHash } : {}) },
    });

    return redirectTo(parentRedirectPath(params.id, request, "parentSaved=1"));
  }

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing && existing.role !== "PARENT") return redirectTo(parentRedirectPath(params.id, request, "parentError=role"));
  const parent = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: { name, isActive: true, ...(password ? { passwordHash: await hashPassword(password) } : {}) },
      })
    : await prisma.user.create({
        data: { username, name, role: "PARENT", isActive: true, passwordHash: await hashPassword(password || "123456") },
      });

  await prisma.parentStudent.upsert({
    where: { parentId_studentId: { parentId: parent.id, studentId: student.id } },
    update: {},
    create: { parentId: parent.id, studentId: student.id },
  });

  return redirectTo(parentRedirectPath(params.id, request, "parentSaved=1"));
}

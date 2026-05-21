import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

export type CurrentUser = {
  id: string;
  username: string;
  name: string;
  role: "ADMIN" | "TEACHER" | "PARENT";
  teacherId: string | null;
};

export function roleHomePath(role: CurrentUser["role"]) {
  if (role === "ADMIN") return "/admin/dashboard";
  if (role === "PARENT") return "/parent/app";
  return "/teacher/app";
}

const cookieName = "attendance_session";
const sessionMaxAgeSeconds = 60 * 60 * 24 * 7;

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

function setSessionCookie(token: string) {
  cookies().set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: sessionMaxAgeSeconds,
    secure: process.env.NODE_ENV === "production",
  });
}

export function clearSessionCookie() {
  cookies().delete(cookieName);
}

export async function createSession(userId: string, options: { setCookie?: boolean } = { setCookie: true }) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionMaxAgeSeconds * 1000);
  await prisma.session.create({
    data: {
      tokenHash: hashSessionToken(token),
      userId,
      expiresAt,
    },
  });
  if (options.setCookie !== false) setSessionCookie(token);
  return { token, expiresAt };
}

export async function deleteSessionToken(token: string) {
  await prisma.session.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
}

export async function deleteCurrentSession() {
  const token = cookies().get(cookieName)?.value;
  clearSessionCookie();
  if (!token) return;
  await deleteSessionToken(token);
}

export async function getCurrentUserFromSessionToken(token?: string | null): Promise<CurrentUser | null> {
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    include: { user: { include: { teacher: true } } },
  });
  if (!session || session.expiresAt <= new Date()) {
    if (session) await prisma.session.delete({ where: { id: session.id } });
    return null;
  }
  const user = session.user;
  if (!user) return null;
  if (!user.isActive || (user.role === "TEACHER" && user.teacher?.status !== "ACTIVE")) return null;
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    teacherId: user.teacher?.id ?? null,
  };
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  return getCurrentUserFromSessionToken(cookies().get(cookieName)?.value);
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect(roleHomePath(user.role));
  return user;
}

export async function requireTeacher() {
  const user = await requireUser();
  if (user.role !== "TEACHER" || !user.teacherId) redirect(roleHomePath(user.role));
  return user;
}

export async function requireParent() {
  const user = await requireUser();
  if (user.role !== "PARENT") redirect(roleHomePath(user.role));
  return user;
}

export function unauthorizedResponse() {
  return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
}

export function forbiddenResponse() {
  return NextResponse.json({ ok: false, error: "FORBIDDEN" }, { status: 403 });
}

export async function requireApiUser() {
  const user = await getCurrentUser();
  if (!user) return { response: unauthorizedResponse() };
  return { user };
}

export async function requireApiAdmin() {
  const auth = await requireApiUser();
  if ("response" in auth) return auth;
  if (auth.user.role !== "ADMIN") return { response: forbiddenResponse() };
  return auth;
}

export async function requireApiTeacher() {
  const auth = await requireApiUser();
  if ("response" in auth) return auth;
  if (auth.user.role !== "TEACHER" || !auth.user.teacherId) return { response: forbiddenResponse() };
  return { user: { ...auth.user, teacherId: auth.user.teacherId } };
}

export async function requireTeacherSessionAccess(lessonSessionId: string, user: CurrentUser) {
  if (user.role === "ADMIN") return true;
  if (user.role !== "TEACHER" || !user.teacherId) return false;
  const count = await prisma.lessonSession.count({ where: { id: lessonSessionId, teacherId: user.teacherId } });
  return count > 0;
}

export async function requireParentStudentAccess(studentId: string, user: CurrentUser) {
  if (user.role === "ADMIN") return true;
  if (user.role !== "PARENT") return false;
  const count = await prisma.parentStudent.count({ where: { parentId: user.id, studentId } });
  return count > 0;
}

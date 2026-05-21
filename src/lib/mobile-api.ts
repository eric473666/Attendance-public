import { NextResponse } from "next/server";

import { getCurrentUser, getCurrentUserFromSessionToken } from "@/lib/auth";

export function mobileOk<T>(data: T) {
  return NextResponse.json({ ok: true, data });
}

export function mobileError(code: string, message: string, status = 400) {
  return NextResponse.json({ ok: false, error: { code, message } }, { status });
}

function getBearerToken(request?: Request) {
  const header = request?.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" ? token : null;
}

export async function getMobileTeacher(request?: Request) {
  const token = getBearerToken(request);
  const user = token ? await getCurrentUserFromSessionToken(token) : await getCurrentUser();
  if (!user) return { response: mobileError("UNAUTHORIZED", "请先登录", 401) };
  if (user.role !== "TEACHER" || !user.teacherId) {
    return { response: mobileError("FORBIDDEN", "当前账号不是可用的老师账号", 403) };
  }
  return { user: { ...user, teacherId: user.teacherId } };
}

export function prefersJson(request: Request) {
  const accept = request.headers.get("accept") ?? "";
  const contentType = request.headers.get("content-type") ?? "";
  return accept.includes("application/json") || contentType.includes("application/json");
}

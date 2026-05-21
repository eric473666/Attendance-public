import { NextResponse } from "next/server";

import { requireApiAdmin } from "@/lib/auth";
import { redirectTo } from "@/lib/http";
import { approveLessonChangeRequest } from "@/lib/lesson-change-requests";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const auth = await requireApiAdmin();
  if ("response" in auth) return auth.response;

  const form = await request.formData();
  const action = String(form.get("action") ?? "");
  const reviewNote = String(form.get("reviewNote") ?? "") || undefined;

  try {
    if (action === "reject") {
      await prisma.lessonChangeRequest.update({
        where: { id: params.id },
        data: {
          status: "REJECTED",
          reviewedById: auth.user.id,
          reviewedAt: new Date(),
          reviewNote: reviewNote ?? null,
        },
      });
      return redirectTo("/admin/change-requests");
    }

    if (action === "approve") {
      await prisma.$transaction(async (tx) => {
        await approveLessonChangeRequest(tx, params.id, auth.user.id, {
          date: String(form.get("date") ?? "") || undefined,
          startTime: String(form.get("startTime") ?? "") || undefined,
          endTime: String(form.get("endTime") ?? "") || undefined,
          teacherId: String(form.get("teacherId") ?? "") || undefined,
          classroomId: String(form.get("classroomId") ?? "") || null,
          note: String(form.get("note") ?? "") || undefined,
          reviewNote,
        });
      });
      return redirectTo("/admin/change-requests");
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "审核失败";
    return redirectTo(`/admin/change-requests?error=${encodeURIComponent(message)}`);
  }

  return NextResponse.json({ ok: false, error: "INVALID_ACTION" }, { status: 400 });
}

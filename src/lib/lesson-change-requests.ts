import { LessonChangeRequestType, Prisma } from "@prisma/client";

import { combineDateAndTime, getDbDateOnly } from "@/lib/date";

type ChangePayload = {
  classId?: string;
  lessonId?: string;
  lessonSessionId?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  teacherId?: string;
  classroomId?: string | null;
  note?: string;
  previousStatus?: string;
};

function payloadString(payload: Prisma.JsonValue | null | undefined, key: keyof ChangePayload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return "";
  const value = payload[key];
  return typeof value === "string" ? value : "";
}

function normalizedPayload(payload: Prisma.JsonValue | null | undefined, overrides: ChangePayload = {}): ChangePayload {
  return {
    classId: (overrides.classId ?? payloadString(payload, "classId")) || undefined,
    lessonId: (overrides.lessonId ?? payloadString(payload, "lessonId")) || undefined,
    lessonSessionId: (overrides.lessonSessionId ?? payloadString(payload, "lessonSessionId")) || undefined,
    date: (overrides.date ?? payloadString(payload, "date")) || undefined,
    startTime: (overrides.startTime ?? payloadString(payload, "startTime")) || undefined,
    endTime: (overrides.endTime ?? payloadString(payload, "endTime")) || undefined,
    teacherId: (overrides.teacherId ?? payloadString(payload, "teacherId")) || undefined,
    classroomId: (overrides.classroomId ?? payloadString(payload, "classroomId")) || null,
    note: (overrides.note ?? payloadString(payload, "note")) || undefined,
    previousStatus: (overrides.previousStatus ?? payloadString(payload, "previousStatus")) || undefined,
  };
}

function requireDateTimes(payload: ChangePayload) {
  if (!payload.date || !payload.startTime || !payload.endTime) throw new Error("请填写日期和时间");
  const lessonDate = getDbDateOnly(new Date(payload.date));
  return {
    lessonDate,
    startTime: combineDateAndTime(lessonDate, payload.startTime),
    endTime: combineDateAndTime(lessonDate, payload.endTime),
  };
}

function toJsonObject(payload: ChangePayload) {
  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined)) as Prisma.InputJsonObject;
}

async function nextSessionNo(tx: Prisma.TransactionClient, lessonId: string) {
  const last = await tx.lessonSession.findFirst({
    where: { lessonId },
    orderBy: { sessionNo: "desc" },
    select: { sessionNo: true },
  });
  return (last?.sessionNo ?? 0) + 1;
}

async function createSessionForLesson(
  tx: Prisma.TransactionClient,
  input: {
    requestId: string;
    lessonId: string;
    classId: string;
    teacherId: string;
    classroomId: string | null;
    type: "EXTRA" | "MAKEUP" | "SPLIT";
    date: string;
    startTime: string;
    endTime: string;
    note?: string;
  },
) {
  const { lessonDate, startTime, endTime } = requireDateTimes(input);
  return tx.lessonSession.create({
    data: {
      lessonId: input.lessonId,
      sessionNo: await nextSessionNo(tx, input.lessonId),
      sessionType: input.type,
      changeRequestId: input.requestId,
      classId: input.classId,
      teacherId: input.teacherId,
      classroomId: input.classroomId,
      lessonDate,
      startTime,
      endTime,
      note: input.note,
    },
  });
}

export async function approveLessonChangeRequest(
  tx: Prisma.TransactionClient,
  requestId: string,
  reviewerId: string,
  overrides: ChangePayload & { reviewNote?: string },
) {
  const request = await tx.lessonChangeRequest.findUnique({
    where: { id: requestId },
    include: { lesson: true, lessonSession: true, class: true },
  });
  if (!request) throw new Error("申请不存在");
  if (request.status !== "PENDING") throw new Error("申请已处理");

  const payload = normalizedPayload(request.payloadJson, overrides);
  let appliedPayload: ChangePayload = payload;

  if (request.type === "RESCHEDULE") {
    const target = request.lessonSession;
    if (!target) throw new Error("调课申请缺少目标场次");
    const { lessonDate, startTime, endTime } = requireDateTimes(payload);
    await tx.lessonSession.update({
      where: { id: target.id },
      data: {
        lessonDate,
        startTime,
        endTime,
        teacherId: payload.teacherId || target.teacherId,
        classroomId: payload.classroomId ?? target.classroomId,
        status: target.status === "PENDING_REVIEW" ? (payload.previousStatus === "SUBMITTED" ? "SUBMITTED" : "PENDING") : target.status,
        modifiedAt: new Date(),
        modifiedBy: reviewerId,
      },
    });
  }

  if (request.type === "CANCEL_SESSION") {
    const target = request.lessonSession;
    if (!target) throw new Error("取消申请缺少目标场次");
    await tx.lessonSession.update({
      where: { id: target.id },
      data: { status: "CANCELLED", modifiedAt: new Date(), modifiedBy: reviewerId },
    });
  }

  if (request.type === "SPLIT_SESSION" || request.type === "MAKEUP_SESSION") {
    const base = request.lessonSession;
    const lesson = request.lesson ?? (base?.lessonId ? await tx.lesson.findUnique({ where: { id: base.lessonId } }) : null);
    if (!base || !lesson) throw new Error("新增场次申请缺少课次");
    await createSessionForLesson(tx, {
      requestId,
      lessonId: lesson.id,
      classId: lesson.classId,
      teacherId: payload.teacherId || base.teacherId,
      classroomId: payload.classroomId ?? base.classroomId,
      type: request.type === "SPLIT_SESSION" ? "SPLIT" : "MAKEUP",
      date: payload.date ?? "",
      startTime: payload.startTime ?? "",
      endTime: payload.endTime ?? "",
      note: payload.note,
    });
  }

  if (request.type === "EXTRA_LESSON") {
    const classId = payload.classId || request.classId;
    if (!classId) throw new Error("新增临时课缺少班级");
    const { lessonDate, startTime, endTime } = requireDateTimes(payload);
    const maxLesson = await tx.lesson.findFirst({
      where: { classId },
      orderBy: { lessonNo: "desc" },
      select: { lessonNo: true },
    });
    const lesson = await tx.lesson.create({
      data: {
        classId,
        lessonNo: (maxLesson?.lessonNo ?? 0) + 1,
        plannedDate: lessonDate,
        plannedStartTime: startTime,
        plannedEndTime: endTime,
        defaultTeacherId: payload.teacherId || request.lessonSession?.teacherId,
        defaultClassroomId: payload.classroomId ?? request.lessonSession?.classroomId ?? null,
        note: payload.note,
      },
    });
    appliedPayload = { ...payload, lessonId: lesson.id };
    const teacherId = payload.teacherId || request.lessonSession?.teacherId || request.class?.teacherId;
    if (!teacherId) throw new Error("新增临时课缺少老师");
    await createSessionForLesson(tx, {
      requestId,
      lessonId: lesson.id,
      classId,
      teacherId,
      classroomId: payload.classroomId ?? request.lessonSession?.classroomId ?? null,
      type: "EXTRA",
      date: payload.date ?? "",
      startTime: payload.startTime ?? "",
      endTime: payload.endTime ?? "",
      note: payload.note,
    });
  }

  await tx.lessonChangeRequest.update({
    where: { id: requestId },
    data: {
      status: "APPROVED",
      reviewedById: reviewerId,
      reviewedAt: new Date(),
      reviewNote: overrides.reviewNote || null,
      approvedPayloadJson: toJsonObject(appliedPayload),
    },
  });
}

export function changeRequestTypeLabel(type: LessonChangeRequestType) {
  const labels: Record<LessonChangeRequestType, string> = {
    RESCHEDULE: "修改上课时间",
    EXTRA_LESSON: "新增临时课",
    MAKEUP_SESSION: "新增补课",
    SPLIT_SESSION: "拆分场次",
    CANCEL_SESSION: "取消课程",
  };
  return labels[type];
}

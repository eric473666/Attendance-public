import { Prisma } from "@prisma/client";
import { unstable_noStore as noStore } from "next/cache";

import { ATTENDANCE_LABELS, getConsumedLessonsByStatus } from "@/lib/attendance";
import { combineDateAndTime, getDayRange, getDbDateOnly, toWeekday } from "@/lib/date";
import { consumeStudentLessonsFIFO } from "@/lib/lesson-billing";
import { prisma } from "@/lib/prisma";

export const lessonListInclude = {
  lesson: true,
  class: { include: { students: { where: { leftAt: null, student: { status: "ACTIVE" } } } } },
  teacher: true,
  classroom: true,
  photos: true,
  attendanceRecords: true,
} satisfies Prisma.LessonSessionInclude;

const ATTENDANCE_MODIFIED_ACTION = "ATTENDANCE_MODIFIED";

function lessonSlotKey(input: { classId: string; teacherId: string; startTime: Date; endTime: Date }) {
  return `${input.classId}:${input.teacherId}:${input.startTime.getTime()}:${input.endTime.getTime()}`;
}

async function getActiveSchedulesForDate(date = new Date()) {
  const lessonDate = getDbDateOnly(date);
  return prisma.courseSchedule.findMany({
    where: {
      weekday: toWeekday(date),
      isActive: true,
      class: { status: "ACTIVE", isActive: true, totalLessons: null },
      teacher: { status: "ACTIVE", isActive: true },
      OR: [{ startDate: null }, { startDate: { lte: lessonDate } }],
      AND: [{ OR: [{ endDate: null }, { endDate: { gte: lessonDate } }] }],
    },
  });
}

type LessonPlanSlot = {
  scheduleId: string;
  lessonDate: Date;
  startTime: Date;
  endTime: Date;
  teacherId: string;
  classroomId: string | null;
};

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function buildLessonPlanSlots(
  schedules: Array<{
    id: string;
    weekday: number;
    startDate: Date | null;
    endDate: Date | null;
    startTime: string;
    endTime: string;
    teacherId: string;
    classroomId: string | null;
  }>,
  totalLessons: number,
) {
  if (totalLessons <= 0 || schedules.length === 0) return [];
  const datedSchedules = schedules.filter((schedule) => schedule.startDate);
  const firstDate = datedSchedules.length > 0
    ? datedSchedules.reduce((min, schedule) => (schedule.startDate! < min ? schedule.startDate! : min), datedSchedules[0].startDate!)
    : getDbDateOnly();
  const slots: LessonPlanSlot[] = [];
  let cursor = getDbDateOnly(firstDate);
  let guard = 0;

  while (slots.length < totalLessons && guard < 2000) {
    const weekday = toWeekday(cursor);
    const active = schedules
      .filter((schedule) => {
        const startDate = schedule.startDate ? getDbDateOnly(schedule.startDate) : cursor;
        const endDate = schedule.endDate ? getDbDateOnly(schedule.endDate) : null;
        return schedule.weekday === weekday && startDate <= cursor && (!endDate || endDate >= cursor);
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    for (const schedule of active) {
      if (slots.length >= totalLessons) break;
      slots.push({
        scheduleId: schedule.id,
        lessonDate: getDbDateOnly(cursor),
        startTime: combineDateAndTime(cursor, schedule.startTime),
        endTime: combineDateAndTime(cursor, schedule.endTime),
        teacherId: schedule.teacherId,
        classroomId: schedule.classroomId,
      });
    }
    cursor = addDays(cursor, 1);
    guard += 1;
  }

  return slots;
}

export async function syncLessonPlanForClass(classId: string) {
  const klass = await prisma.teachingClass.findUnique({
    where: { id: classId },
    include: {
      schedules: {
        where: { isActive: true },
        orderBy: [{ startDate: "asc" }, { weekday: "asc" }, { startTime: "asc" }],
      },
    },
  });
  if (!klass || !klass.totalLessons || klass.totalLessons <= 0 || klass.status !== "ACTIVE" || !klass.isActive) return;

  const totalLessons = klass.totalLessons;
  const slots = buildLessonPlanSlots(klass.schedules, totalLessons);
  if (slots.length === 0) return;

  await prisma.$transaction(async (tx) => {
    for (const [index, slot] of slots.entries()) {
      const lessonNo = index + 1;
      const lesson = await tx.lesson.upsert({
        where: { classId_lessonNo: { classId: klass.id, lessonNo } },
        update: {
          plannedDate: slot.lessonDate,
          plannedStartTime: slot.startTime,
          plannedEndTime: slot.endTime,
          defaultTeacherId: slot.teacherId,
          defaultClassroomId: slot.classroomId,
          status: "PLANNED",
        },
        create: {
          classId: klass.id,
          lessonNo,
          plannedDate: slot.lessonDate,
          plannedStartTime: slot.startTime,
          plannedEndTime: slot.endTime,
          defaultTeacherId: slot.teacherId,
          defaultClassroomId: slot.classroomId,
        },
      });

      const existingSession = await tx.lessonSession.findFirst({
        where: {
          OR: [
            { lessonId: lesson.id, sessionNo: 1 },
            {
              classId: klass.id,
              teacherId: slot.teacherId,
              lessonDate: slot.lessonDate,
              startTime: slot.startTime,
              endTime: slot.endTime,
            },
          ],
        },
        orderBy: { createdAt: "asc" },
      });

      if (existingSession) {
        if (existingSession.status === "PENDING") {
          await tx.lessonSession.update({
            where: { id: existingSession.id },
            data: {
              lessonId: lesson.id,
              sessionNo: 1,
              sessionType: "REGULAR",
              scheduleId: slot.scheduleId,
              classId: klass.id,
              teacherId: slot.teacherId,
              classroomId: slot.classroomId,
              lessonDate: slot.lessonDate,
              startTime: slot.startTime,
              endTime: slot.endTime,
            },
          });
        } else if (!existingSession.lessonId) {
          await tx.lessonSession.update({
            where: { id: existingSession.id },
            data: { lessonId: lesson.id, sessionNo: 1, sessionType: "REGULAR" },
          });
        }
      } else {
        await tx.lessonSession.create({
          data: {
            lessonId: lesson.id,
            sessionNo: 1,
            sessionType: "REGULAR",
            scheduleId: slot.scheduleId,
            classId: klass.id,
            teacherId: slot.teacherId,
            classroomId: slot.classroomId,
            lessonDate: slot.lessonDate,
            startTime: slot.startTime,
            endTime: slot.endTime,
          },
        });
      }
    }

    await tx.lesson.updateMany({
      where: { classId: klass.id, lessonNo: { gt: totalLessons }, status: "PLANNED" },
      data: { status: "CANCELLED" },
    });
    await tx.lessonSession.updateMany({
      where: { classId: klass.id, lesson: { lessonNo: { gt: totalLessons } }, status: "PENDING" },
      data: { status: "CANCELLED" },
    });
  });
}

export async function syncLessonSessionsFromSchedules(date = new Date()) {
  const { start } = getDayRange(date);
  const lessonDate = getDbDateOnly(date);
  const schedules = await getActiveSchedulesForDate(date);
  const activeScheduleIds = schedules.map((schedule) => schedule.id);
  const activeScheduleSlots = schedules.map((schedule) => {
    const startTime = combineDateAndTime(start, schedule.startTime);
    const endTime = combineDateAndTime(start, schedule.endTime);
    return {
      schedule,
      startTime,
      endTime,
      key: lessonSlotKey({
        classId: schedule.classId,
        teacherId: schedule.teacherId,
        startTime,
        endTime,
      }),
    };
  });
  const activeSlotKeys = new Set(activeScheduleSlots.map((slot) => slot.key));

  const pendingLessons = await prisma.lessonSession.findMany({
    where: { lessonDate, status: "PENDING" },
    select: { id: true, classId: true, teacherId: true, startTime: true, endTime: true },
  });

  const obsoletePendingLessonIds = pendingLessons
    .filter((lesson) => !activeSlotKeys.has(lessonSlotKey(lesson)))
    .map((lesson) => lesson.id);

  if (obsoletePendingLessonIds.length > 0) {
    await prisma.lessonSession.updateMany({
      where: { id: { in: obsoletePendingLessonIds } },
      data: { status: "CANCELLED" },
    });
  }

  for (const { schedule, startTime, endTime } of activeScheduleSlots) {
    const exists = await prisma.lessonSession.findFirst({
      where: {
        lessonDate,
        classId: schedule.classId,
        teacherId: schedule.teacherId,
        startTime,
        endTime,
      },
    });
    if (exists) {
      await prisma.lessonSession.update({
        where: { id: exists.id },
        data: {
          scheduleId: schedule.id,
          classroomId: schedule.classroomId,
          status: exists.status === "CANCELLED" ? "PENDING" : exists.status,
        },
      });
      continue;
    }
    try {
      await prisma.lessonSession.create({
        data: {
          scheduleId: schedule.id,
          classId: schedule.classId,
          teacherId: schedule.teacherId,
          classroomId: schedule.classroomId,
          lessonDate,
          startTime,
          endTime,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
      throw error;
    }
  }

  return { activeScheduleIds, activeSlotKeys };
}

export async function createLessonSessionsFromSchedules(date = new Date()) {
  await syncLessonSessionsFromSchedules(date);
}

export async function syncLessonSessionsForDates(dates: Date[]) {
  for (const date of dates) {
    await syncLessonSessionsFromSchedules(date);
  }
}

export async function getTodayLessonsForAdmin() {
  await syncLessonSessionsFromSchedules();
  return prisma.lessonSession.findMany({
    where: {
      lessonDate: getDbDateOnly(),
      status: { not: "CANCELLED" },
    },
    include: lessonListInclude,
    orderBy: { startTime: "asc" },
  });
}

export async function getTodayLessonsForTeacher(teacherId: string) {
  await syncLessonSessionsFromSchedules();
  return prisma.lessonSession.findMany({
    where: {
      teacherId,
      lessonDate: getDbDateOnly(),
      status: { not: "CANCELLED" },
    },
    include: lessonListInclude,
    orderBy: { startTime: "asc" },
  });
}

export async function getLessonDetail(id: string) {
  noStore();
  return prisma.lessonSession.findUnique({
    where: { id },
    include: {
      class: {
        include: {
          students: { where: { leftAt: null, student: { status: "ACTIVE" } }, include: { student: true }, orderBy: { joinedAt: "asc" } },
        },
      },
      lesson: true,
      teacher: true,
      classroom: { include: { campus: true } },
      photos: { orderBy: { sortOrder: "asc" } },
      attendanceRecords: { include: { student: true }, orderBy: { createdAt: "asc" } },
    },
  });
}

export async function getAttendanceAuditLogs(lessonSessionId: string) {
  return prisma.auditLog.findMany({
    where: {
      action: ATTENDANCE_MODIFIED_ACTION,
      entityType: "LessonSession",
      entityId: lessonSessionId,
    },
    orderBy: { createdAt: "desc" },
  });
}

function buildAttendanceSnapshot(
  records: Array<{ studentId: string; status: "PRESENT" | "LATE" | "LEAVE" | "ABSENT"; note?: string | null; student?: { name: string } }>,
) {
  return records.map((record) => ({
    studentId: record.studentId,
    studentName: record.student?.name,
    status: record.status,
    note: record.note ?? null,
  }));
}

function buildAttendanceChangeNote({
  before,
  after,
  beforeNote,
  afterNote,
}: {
  before: ReturnType<typeof buildAttendanceSnapshot>;
  after: ReturnType<typeof buildAttendanceSnapshot>;
  beforeNote?: string | null;
  afterNote?: string | null;
}) {
  const beforeByStudent = new Map(before.map((record) => [record.studentId, record]));
  const changes = after.flatMap((record) => {
    const previous = beforeByStudent.get(record.studentId);
    if (!previous) return [];
    const parts: string[] = [];
    if (previous.status !== record.status) {
      parts.push(`${record.studentName ?? "学生"}：${ATTENDANCE_LABELS[previous.status]}改为${ATTENDANCE_LABELS[record.status]}`);
    }
    if ((previous.note ?? "") !== (record.note ?? "")) {
      parts.push(`${record.studentName ?? "学生"}备注已修改`);
    }
    return parts;
  });

  if ((beforeNote ?? "") !== (afterNote ?? "")) changes.push("课堂备注已修改");
  return changes.length > 0 ? changes.join("；") : "保存了考勤内容，未发现状态变化";
}

export async function submitAttendance(input: {
  lessonSessionId: string;
  records: Array<{ studentId: string; status: "PRESENT" | "LATE" | "LEAVE" | "ABSENT"; note?: string }>;
  note?: string;
  currentUser: { id: string; role: "ADMIN" | "TEACHER" | "PARENT"; teacherId: string | null };
  actualSchedule?: {
    date?: string;
    startTime?: string;
    endTime?: string;
    forceReview?: boolean;
  };
  submissionMeta?: {
    ip?: string | null;
    userAgent?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
}) {
  const lesson = await getLessonDetail(input.lessonSessionId);
  if (!lesson) throw new Error("课程不存在");
  if (input.currentUser.role === "PARENT") throw new Error("学生账号不能提交考勤");
  if (input.currentUser.role === "TEACHER" && lesson.teacherId !== input.currentUser.teacherId) {
    throw new Error("不能提交其他老师的课程");
  }
  const isModification = lesson.status === "SUBMITTED";
  if (isModification && input.currentUser.role === "TEACHER") {
    const modificationCount = await prisma.auditLog.count({
      where: {
        action: ATTENDANCE_MODIFIED_ACTION,
        entityType: "LessonSession",
        entityId: lesson.id,
        userId: input.currentUser.id,
      },
    });
    if (modificationCount >= 5) throw new Error("本节课最多修改 5 次，超过请联系管理");
  }
  if (lesson.photos.length < 1) throw new Error("每节课至少上传 1 张课堂照片");
  if (lesson.photos.length > 4) throw new Error("每节课最多上传 4 张课堂照片");

  if (lesson.status === "CANCELLED") throw new Error("课程已取消，不能提交考勤");
  if (lesson.status === "PENDING_REVIEW") throw new Error("课程变更待审核，审核完成后再提交考勤");
  const activeStudentIds = lesson.class.students.map((link) => link.studentId);
  const submittedIds = new Set(input.records.map((record) => record.studentId));
  if (submittedIds.size !== input.records.length) throw new Error("学生考勤记录重复");
  const validStatuses = new Set(["PRESENT", "LATE", "LEAVE", "ABSENT"]);
  if (input.records.some((record) => !validStatuses.has(record.status))) throw new Error("考勤状态不合法");
  if (activeStudentIds.some((studentId) => !submittedIds.has(studentId))) {
    throw new Error("班级内每个学生都必须有考勤状态");
  }

  const beforeSnapshot = buildAttendanceSnapshot(lesson.attendanceRecords);
  const afterSnapshot = buildAttendanceSnapshot(
    input.records.map((record) => ({
      ...record,
      student: lesson.class.students.find((link) => link.studentId === record.studentId)?.student,
    })),
  );
  const changeNote = buildAttendanceChangeNote({
    before: beforeSnapshot,
    after: afterSnapshot,
    beforeNote: lesson.note,
    afterNote: input.note,
  });
  const actualSchedule = parseActualSchedule(input.actualSchedule, lesson);
  const actualScheduleDiffers = Boolean(
    actualSchedule &&
      (actualSchedule.lessonDate.getTime() !== lesson.lessonDate.getTime() ||
        actualSchedule.startTime.getTime() !== lesson.startTime.getTime() ||
        actualSchedule.endTime.getTime() !== lesson.endTime.getTime()),
  );

  return prisma.$transaction(async (tx) => {
    const location = calculateLessonLocationMeta(lesson, input.submissionMeta);
    const needsScheduleReview =
      input.currentUser.role === "TEACHER" &&
      (lessonNeedsScheduleReview(lesson) || actualScheduleDiffers || input.actualSchedule?.forceReview);
    if (needsScheduleReview) {
      const previousStatus = lesson.status === "SUBMITTED" ? "SUBMITTED" : "PENDING";
      const reviewDate = actualSchedule?.lessonDate ?? lesson.lessonDate;
      const reviewStartTime = actualSchedule?.startTime ?? lesson.startTime;
      const reviewEndTime = actualSchedule?.endTime ?? lesson.endTime;
      await tx.lessonChangeRequest.create({
        data: {
          type: "RESCHEDULE",
          status: "PENDING",
          classId: lesson.classId,
          lessonId: lesson.lessonId,
          lessonSessionId: lesson.id,
          requestedById: input.currentUser.id,
          reason: "实际场次时间与课次计划不同，提交考勤后自动进入审核",
          payloadJson: {
            lessonSessionId: lesson.id,
            date: reviewDate.toISOString().slice(0, 10),
            startTime: timeInputValue(reviewStartTime),
            endTime: timeInputValue(reviewEndTime),
            teacherId: lesson.teacherId,
            classroomId: lesson.classroomId,
            previousStatus,
          },
        },
      });
      return tx.lessonSession.update({
        where: { id: lesson.id },
        data: {
          status: "PENDING_REVIEW",
          submittedAt: new Date(),
          submittedBy: input.currentUser.id,
          submitIp: input.submissionMeta?.ip ?? null,
          submitUserAgent: input.submissionMeta?.userAgent ?? null,
          submitLatitude: input.submissionMeta?.latitude ?? null,
          submitLongitude: input.submissionMeta?.longitude ?? null,
          locationDistanceMeters: location.distanceMeters,
          locationFlag: location.flag,
          note: input.note,
          modifiedAt: new Date(),
          modifiedBy: input.currentUser.id,
        },
      });
    }
    if (input.currentUser.role !== "ADMIN" && !isModification) {
      const locked = await tx.lessonSession.updateMany({
        where: { id: lesson.id, status: "PENDING" },
        data: {
          status: "SUBMITTED",
          submittedAt: new Date(),
          submittedBy: input.currentUser.id,
          submitIp: input.submissionMeta?.ip ?? null,
          submitUserAgent: input.submissionMeta?.userAgent ?? null,
          submitLatitude: input.submissionMeta?.latitude ?? null,
          submitLongitude: input.submissionMeta?.longitude ?? null,
          locationDistanceMeters: location.distanceMeters,
          locationFlag: location.flag,
          note: input.note,
          modifiedAt: new Date(),
          modifiedBy: input.currentUser.id,
        },
      });
      if (locked.count !== 1) throw new Error("考勤已提交，请勿重复提交");
    }
    for (const record of input.records) {
      if (!activeStudentIds.includes(record.studentId)) continue;
      await tx.attendanceRecord.upsert({
        where: { lessonSessionId_studentId: { lessonSessionId: lesson.id, studentId: record.studentId } },
        update: {
          status: record.status,
          consumedLessons: getConsumedLessonsByStatus(record.status),
          note: record.note,
        },
        create: {
          lessonSessionId: lesson.id,
          studentId: record.studentId,
          status: record.status,
          consumedLessons: getConsumedLessonsByStatus(record.status),
          note: record.note,
        },
      });
      await consumeStudentLessonsFIFO(tx, {
        studentId: record.studentId,
        lessonSessionId: lesson.id,
        quantity: getConsumedLessonsByStatus(record.status),
        operatorId: input.currentUser.id,
      });
    }
    const updatedLesson = await tx.lessonSession.update({
      where: { id: lesson.id },
      data: {
        status: "SUBMITTED",
        submittedAt: lesson.submittedAt ?? new Date(),
        submittedBy: lesson.submittedBy ?? input.currentUser.id,
        submitIp: input.submissionMeta?.ip ?? lesson.submitIp,
        submitUserAgent: input.submissionMeta?.userAgent ?? lesson.submitUserAgent,
        submitLatitude: input.submissionMeta?.latitude ?? lesson.submitLatitude,
        submitLongitude: input.submissionMeta?.longitude ?? lesson.submitLongitude,
        locationDistanceMeters: location.distanceMeters ?? lesson.locationDistanceMeters,
        locationFlag: location.flag,
        note: input.note,
        modifiedAt: new Date(),
        modifiedBy: input.currentUser.id,
      },
    });
    if (isModification) {
      await tx.auditLog.create({
        data: {
          userId: input.currentUser.id,
          action: ATTENDANCE_MODIFIED_ACTION,
          entityType: "LessonSession",
          entityId: lesson.id,
          beforeJson: { records: beforeSnapshot, note: lesson.note },
          afterJson: { records: afterSnapshot, note: input.note ?? null },
          note: changeNote,
        },
      });
    }
    return updatedLesson;
  });
}

function parseActualSchedule(
  schedule: { date?: string; startTime?: string; endTime?: string; forceReview?: boolean } | undefined,
  lesson: NonNullable<Awaited<ReturnType<typeof getLessonDetail>>>,
) {
  if (!schedule?.date && !schedule?.startTime && !schedule?.endTime) return null;
  if (!schedule.date || !schedule.startTime || !schedule.endTime) throw new Error("请填写完整的上课日期和时间");
  const parsedDate = new Date(schedule.date);
  if (Number.isNaN(parsedDate.getTime())) throw new Error("上课日期格式不正确");
  const lessonDate = getDbDateOnly(parsedDate);
  const startTime = combineDateAndTime(lessonDate, schedule.startTime);
  const endTime = combineDateAndTime(lessonDate, schedule.endTime);
  if (endTime <= startTime) throw new Error("结束时间必须晚于开始时间");
  return {
    lessonDate,
    startTime,
    endTime,
    differs:
      lessonDate.getTime() !== lesson.lessonDate.getTime() ||
      startTime.getTime() !== lesson.startTime.getTime() ||
      endTime.getTime() !== lesson.endTime.getTime(),
  };
}

function lessonNeedsScheduleReview(lesson: NonNullable<Awaited<ReturnType<typeof getLessonDetail>>>) {
  if (!lesson.lesson) return false;
  if (!lesson.lesson.plannedDate || !lesson.lesson.plannedStartTime || !lesson.lesson.plannedEndTime) return false;
  return (
    lesson.lessonDate.getTime() !== lesson.lesson.plannedDate.getTime() ||
    lesson.startTime.getTime() !== lesson.lesson.plannedStartTime.getTime() ||
    lesson.endTime.getTime() !== lesson.lesson.plannedEndTime.getTime()
  );
}

function timeInputValue(date: Date) {
  return date.toTimeString().slice(0, 5);
}

function calculateLessonLocationMeta(
  lesson: Awaited<ReturnType<typeof getLessonDetail>>,
  meta?: { latitude?: number | null; longitude?: number | null },
) {
  const campus = lesson?.classroom?.campus;
  if (!meta?.latitude || !meta.longitude || !campus?.latitude || !campus.longitude) {
    return { distanceMeters: null, flag: "NOT_PROVIDED" as const };
  }
  const distanceMeters = haversineMeters(meta.latitude, meta.longitude, campus.latitude, campus.longitude);
  return {
    distanceMeters,
    flag: distanceMeters > campus.allowedRadiusMeters ? "ABNORMAL" as const : "NORMAL" as const,
  };
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const radius = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(radius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function toRad(value: number) {
  return (value * Math.PI) / 180;
}

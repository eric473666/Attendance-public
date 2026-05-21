import type { AttendanceStatus } from "@prisma/client";

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: "出勤",
  LATE: "迟到",
  LEAVE: "请假",
  ABSENT: "缺勤",
};

export function getConsumedLessonsByStatus(status: AttendanceStatus): number {
  if (status === "PRESENT") return 1;
  if (status === "LATE") return 1;
  return 0;
}

export function countStatuses(records: Array<{ status: AttendanceStatus }>) {
  return records.reduce(
    (acc, record) => {
      acc[record.status] += 1;
      return acc;
    },
    { PRESENT: 0, LATE: 0, LEAVE: 0, ABSENT: 0 } as Record<AttendanceStatus, number>,
  );
}

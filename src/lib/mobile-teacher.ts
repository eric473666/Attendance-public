import { countStatuses } from "@/lib/attendance";
import { formatDate, formatTime } from "@/lib/date";

type MobileLessonInput = {
  id: string;
  lessonDate: Date;
  startTime: Date;
  endTime: Date;
  status: "PENDING" | "PENDING_REVIEW" | "SUBMITTED" | "CANCELLED";
  note: string | null;
  sessionNo?: number;
  lesson: { lessonNo: number } | null;
  class: { name: string; students: unknown[] };
  teacher: { name: string };
  classroom: { name: string } | null;
  photos: unknown[];
  attendanceRecords: Array<{ status: "PRESENT" | "LATE" | "LEAVE" | "ABSENT" }>;
};

export function toMobileLessonSummary(lesson: MobileLessonInput) {
  const counts = countStatuses(lesson.attendanceRecords);
  return {
    id: lesson.id,
    date: formatDate(lesson.lessonDate),
    startTime: formatTime(lesson.startTime),
    endTime: formatTime(lesson.endTime),
    status: lesson.status,
    lessonNo: lesson.lesson?.lessonNo ?? null,
    sessionNo: lesson.sessionNo ?? 1,
    className: lesson.class.name,
    teacherName: lesson.teacher.name,
    classroomName: lesson.classroom?.name ?? null,
    studentCount: lesson.class.students.length,
    photoCount: lesson.photos.length,
    attendance: counts,
  };
}


import { AttendanceStatus } from "@prisma/client";
import * as XLSX from "xlsx";

import { getMonthRange } from "@/lib/date";
import { prisma } from "@/lib/prisma";

const statusList: AttendanceStatus[] = ["PRESENT", "LATE", "LEAVE", "ABSENT"];

export async function getMonthlyStudentReport(month: string) {
  const { start, end } = getMonthRange(month);
  const students = await prisma.student.findMany({
    include: {
      attendanceRecords: {
        where: { lessonSession: { lessonDate: { gte: start, lt: end }, status: "SUBMITTED" } },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  return students.map((student) => {
    const counts = countByStatus(student.attendanceRecords);
    return {
      name: student.name,
      grade: student.grade ?? "",
      presentCount: counts.PRESENT,
      lateCount: counts.LATE,
      leaveCount: counts.LEAVE,
      absentCount: counts.ABSENT,
      consumedLessons: sumConsumed(student.attendanceRecords),
    };
  });
}

export async function getMonthlyTeacherReport(month: string) {
  const { start, end } = getMonthRange(month);
  const teachers = await prisma.teacher.findMany({
    include: {
      lessons: {
        where: { lessonDate: { gte: start, lt: end }, status: "SUBMITTED" },
        include: { attendanceRecords: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  return teachers.map((teacher) => {
    const records = teacher.lessons.flatMap((lesson) => lesson.attendanceRecords);
    return {
      name: teacher.name,
      lessonCount: teacher.lessons.length,
      studentAttendances: records.length,
      consumedLessons: sumConsumed(records),
    };
  });
}

export async function getMonthlyClassReport(month: string) {
  const { start, end } = getMonthRange(month);
  const classes = await prisma.teachingClass.findMany({
    include: {
      teacher: true,
      lessons: {
        where: { lessonDate: { gte: start, lt: end }, status: "SUBMITTED" },
        include: { attendanceRecords: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  return classes.map((item) => {
    const records = item.lessons.flatMap((lesson) => lesson.attendanceRecords);
    return {
      name: item.name,
      teacherName: item.teacher?.name ?? "",
      lessonCount: item.lessons.length,
      studentAttendances: records.length,
      consumedLessons: sumConsumed(records),
    };
  });
}

export async function getMonthlyReport(month: string) {
  const [students, teachers, classes] = await Promise.all([
    getMonthlyStudentReport(month),
    getMonthlyTeacherReport(month),
    getMonthlyClassReport(month),
  ]);
  return { students, teachers, classes };
}

export async function exportMonthlyReportToExcel(month: string) {
  const report = await getMonthlyReport(month);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      report.students.map((row) => ({
        学生姓名: row.name,
        年级: row.grade,
        到课次数: row.presentCount,
        迟到次数: row.lateCount,
        请假次数: row.leaveCount,
        缺勤次数: row.absentCount,
        本月消耗课时: row.consumedLessons,
        学生单价: "",
        本月学费: "",
        备注: "",
      })),
    ),
    "学生月度课时",
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      report.teachers.map((row) => ({
        老师姓名: row.name,
        本月课程节数: row.lessonCount,
        上课学生人次: row.studentAttendances,
        本月消耗课时: row.consumedLessons,
        老师课酬单价: "",
        本月工资: "",
        备注: "",
      })),
    ),
    "老师月度统计",
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(
      report.classes.map((row) => ({
        班级名称: row.name,
        老师: row.teacherName,
        本月课程节数: row.lessonCount,
        上课学生人次: row.studentAttendances,
        本月消耗课时: row.consumedLessons,
        备注: "",
      })),
    ),
    "班级月度统计",
  );
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

function countByStatus(records: Array<{ status: AttendanceStatus }>) {
  return statusList.reduce(
    (acc, status) => {
      acc[status] = records.filter((record) => record.status === status).length;
      return acc;
    },
    { PRESENT: 0, LATE: 0, LEAVE: 0, ABSENT: 0 } as Record<AttendanceStatus, number>,
  );
}

function sumConsumed(records: Array<{ consumedLessons: number }>) {
  return records.reduce((sum, record) => sum + record.consumedLessons, 0);
}

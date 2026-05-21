import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const managedMarker = "generated:boarding-and-weekend-courses";
const grades = ["一年级", "二年级", "三年级", "四年级", "五年级", "六年级"];
const weekendSubjects = ["语文", "数学", "英语", "书法", "美术"];
const startDate = new Date("2026-01-01T00:00:00+08:00");
const endDate = new Date("2027-01-01T00:00:00+08:00");

function pickMany<T>(items: T[], min: number, max: number) {
  const count = Math.min(items.length, min + Math.floor(Math.random() * (max - min + 1)));
  const shuffled = [...items].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function pickOne<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function timeSlot() {
  const starts = [
    "08:00",
    "08:30",
    "09:00",
    "09:30",
    "10:00",
    "10:30",
    "13:00",
    "13:30",
    "14:00",
    "14:30",
    "15:00",
    "15:30",
    "16:00",
    "16:30",
    "17:00",
  ];
  const start = pickOne(starts);
  const [hourText, minute] = start.split(":");
  const end = `${String(Number(hourText) + 2).padStart(2, "0")}:${minute}`;
  return { start, end };
}

async function upsertClass(input: { name: string; grade: string; subject: string; teacherId: string; studentIds: string[] }) {
  const existing = await prisma.teachingClass.findFirst({ where: { name: input.name } });
  const klass = existing
    ? await prisma.teachingClass.update({
        where: { id: existing.id },
        data: {
          gradeTag: input.grade,
          subjectTag: input.subject,
          teacherId: input.teacherId,
          note: managedMarker,
          status: "ACTIVE",
          isActive: true,
          archivedAt: null,
        },
      })
    : await prisma.teachingClass.create({
        data: {
          name: input.name,
          gradeTag: input.grade,
          subjectTag: input.subject,
          teacherId: input.teacherId,
          note: managedMarker,
        },
      });

  for (const studentId of input.studentIds) {
    await prisma.classStudent.upsert({
      where: { classId_studentId: { classId: klass.id, studentId } },
      update: { leftAt: null },
      create: { classId: klass.id, studentId },
    });
  }

  return klass;
}

async function ensureSchedule(input: {
  classId: string;
  teacherId: string;
  classroomId?: string;
  weekday: number;
  startTime: string;
  endTime: string;
}) {
  const existing = await prisma.courseSchedule.findFirst({
    where: {
      classId: input.classId,
      weekday: input.weekday,
      startDate,
      endDate,
      note: managedMarker,
    },
  });

  if (existing) {
    return prisma.courseSchedule.update({
      where: { id: existing.id },
      data: {
        teacherId: input.teacherId,
        classroomId: input.classroomId,
        startTime: input.startTime,
        endTime: input.endTime,
        isActive: true,
      },
    });
  }

  return prisma.courseSchedule.create({
    data: {
      classId: input.classId,
      teacherId: input.teacherId,
      classroomId: input.classroomId,
      weekday: input.weekday,
      startDate,
      endDate,
      startTime: input.startTime,
      endTime: input.endTime,
      note: managedMarker,
    },
  });
}

async function main() {
  const generatedClasses = await prisma.teachingClass.findMany({
    where: { note: managedMarker },
    select: { id: true },
  });
  const generatedClassIds = generatedClasses.map((item) => item.id);

  if (generatedClassIds.length > 0) {
    await prisma.attendanceRecord.deleteMany({ where: { lessonSession: { classId: { in: generatedClassIds } } } });
    await prisma.attendancePhoto.deleteMany({ where: { lessonSession: { classId: { in: generatedClassIds } } } });
    await prisma.lessonSession.deleteMany({ where: { classId: { in: generatedClassIds } } });
    await prisma.courseSchedule.deleteMany({ where: { classId: { in: generatedClassIds } } });
    await prisma.classStudent.deleteMany({ where: { classId: { in: generatedClassIds } } });
    await prisma.teachingClass.deleteMany({ where: { id: { in: generatedClassIds } } });
  }

  const [students, teachers, classrooms] = await Promise.all([
    prisma.student.findMany({ where: { status: "ACTIVE", archivedAt: null } }),
    prisma.teacher.findMany({ where: { status: "ACTIVE", isActive: true } }),
    prisma.classroom.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  if (classrooms.length === 0) throw new Error("请先创建至少一个教室");

  let classCount = 0;
  let scheduleCount = 0;

  for (const grade of grades) {
    const gradeStudents = students.filter((student) => student.grade === grade);
    const boardingTeacher = teachers.find((teacher) => teacher.name === `${grade}托管老师`);

    if (!boardingTeacher) throw new Error(`找不到 ${grade}托管老师`);
    if (gradeStudents.length === 0) throw new Error(`${grade} 没有可用学生`);

    const boardingClass = await upsertClass({
      name: `${grade}托管班`,
      grade,
      subject: "托管",
      teacherId: boardingTeacher.id,
      studentIds: gradeStudents.map((student) => student.id),
    });
    const boardingClassroom = pickOne(classrooms);
    classCount += 1;

    for (const weekday of [1, 2, 3, 4, 5]) {
      await ensureSchedule({
        classId: boardingClass.id,
        teacherId: boardingTeacher.id,
        classroomId: boardingClassroom.id,
        weekday,
        startTime: "15:00",
        endTime: "21:00",
      });
      scheduleCount += 1;
    }

    const subjects = pickMany(weekendSubjects, 3, 5);
    for (const subject of subjects) {
      const eligibleTeachers = teachers.filter((teacher) => {
        const tags = Array.isArray(teacher.subjectTags) ? teacher.subjectTags.map(String) : [];
        return !tags.includes("托管") && (tags.length === 0 || tags.includes(subject));
      });
      const teacher = pickOne(eligibleTeachers.length > 0 ? eligibleTeachers : teachers.filter((item) => item.id !== boardingTeacher.id));
      const courseClass = await upsertClass({
        name: `${grade}${subject}班`,
        grade,
        subject,
        teacherId: teacher.id,
        studentIds: gradeStudents.map((student) => student.id),
      });
      classCount += 1;

      const slot = timeSlot();
      await ensureSchedule({
        classId: courseClass.id,
        teacherId: teacher.id,
        classroomId: pickOne(classrooms).id,
        weekday: pickOne([6, 7]),
        startTime: slot.start,
        endTime: slot.end,
      });
      scheduleCount += 1;
    }
  }

  console.log(`Created or updated ${classCount} classes and ${scheduleCount} schedules.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

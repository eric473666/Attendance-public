import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function dateOnly(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function weekday(date: Date) {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

function atTime(date: Date, time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  const result = dateOnly(date);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

async function main() {
  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {
      name: "管理员",
      role: "ADMIN",
      isActive: true,
      passwordHash: await bcrypt.hash("local-admin-password", 10),
    },
    create: {
      username: "admin",
      passwordHash: await bcrypt.hash("local-admin-password", 10),
      name: "管理员",
      role: "ADMIN",
    },
  });

  const teacherUser = await prisma.user.upsert({
    where: { username: "teacher1" },
    update: {
      name: "张老师",
      role: "TEACHER",
      isActive: true,
      passwordHash: await bcrypt.hash("local-teacher-password", 10),
    },
    create: {
      username: "teacher1",
      passwordHash: await bcrypt.hash("local-teacher-password", 10),
      name: "张老师",
      role: "TEACHER",
    },
  });

  const teacher = await prisma.teacher.upsert({
    where: { userId: teacherUser.id },
    update: { name: "张老师", isActive: true },
    create: { userId: teacherUser.id, name: "张老师", phone: "13800000000" },
  });

  const classroom = await prisma.classroom.upsert({
    where: { id: "seed-classroom-a" },
    update: {},
    create: { id: "seed-classroom-a", name: "教室 A", location: "默认教室" },
  });

  const teachingClass = await prisma.teachingClass.upsert({
    where: { id: "seed-class-grade3-math" },
    update: { name: "三年级数学班", teacherId: teacher.id, gradeTag: "三年级", subjectTag: "数学", isActive: true },
    create: {
      id: "seed-class-grade3-math",
      name: "三年级数学班",
      gradeTag: "三年级",
      subjectTag: "数学",
      teacherId: teacher.id,
      note: "一阶段测试班级",
    },
  });

  const students = await Promise.all(
    ["小明", "小红", "小李", "小王"].map((name) =>
      prisma.student.upsert({
        where: { id: `seed-student-${name}` },
        update: { name, grade: "三年级", status: "ACTIVE" },
        create: { id: `seed-student-${name}`, name, grade: "三年级" },
      }),
    ),
  );

  for (const student of students) {
    await prisma.classStudent.upsert({
      where: { classId_studentId: { classId: teachingClass.id, studentId: student.id } },
      update: { leftAt: null },
      create: { classId: teachingClass.id, studentId: student.id },
    });
  }

  const today = dateOnly(new Date());
  const schedule = await prisma.courseSchedule.upsert({
    where: { id: "seed-schedule-grade3-math" },
    update: {
      classId: teachingClass.id,
      teacherId: teacher.id,
      classroomId: classroom.id,
      weekday: weekday(today),
      startDate: today,
      endDate: null,
      startTime: "14:00",
      endTime: "15:30",
      isActive: true,
    },
    create: {
      id: "seed-schedule-grade3-math",
      classId: teachingClass.id,
      teacherId: teacher.id,
      classroomId: classroom.id,
      weekday: weekday(today),
      startDate: today,
      endDate: null,
      startTime: "14:00",
      endTime: "15:30",
    },
  });

  const existing = await prisma.lessonSession.findFirst({
    where: { scheduleId: schedule.id, lessonDate: today },
  });

  if (!existing) {
    await prisma.lessonSession.create({
      data: {
        scheduleId: schedule.id,
        classId: teachingClass.id,
        teacherId: teacher.id,
        classroomId: classroom.id,
        lessonDate: today,
        startTime: atTime(today, "14:00"),
        endTime: atTime(today, "15:30"),
      },
    });
  }

  console.log(`Seed completed. Admin: ${admin.username}, Teacher: ${teacherUser.username}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const grades = ["学前", "一年级", "二年级", "三年级", "四年级", "五年级", "六年级", "七年级", "八年级", "九年级", "小升初"];
const allSubjects = ["语文", "数学", "英语", "物理", "化学", "生物", "书法", "美术", "围棋", "小主持", "托管"];
const academicSubjects = ["语文", "数学", "英语", "物理", "化学", "生物"];
const artSubjects = ["书法", "美术", "围棋", "小主持"];

const studentNames = [
  "王子涵", "李梓轩", "张欣怡", "刘浩然", "陈思源", "杨雨桐", "赵梓涵", "黄宇航", "周诗涵", "吴嘉怡",
  "徐晨曦", "孙一诺", "胡俊杰", "朱梦瑶", "高子墨", "林若溪", "何奕辰", "郭佳宁", "马艺涵", "罗昊天",
  "梁语嫣", "宋子睿", "郑依依", "谢宇泽", "唐诗琪", "韩嘉乐", "曹悦宁", "许睿哲", "邓欣然", "冯梓萱",
  "曾浩宇", "彭思彤", "萧可欣", "蔡铭轩", "潘雨欣", "袁子豪", "于佳琪", "董明轩", "余心怡", "苏泽宇",
  "叶晨希", "魏欣妍", "蒋一凡", "田若琳", "杜宇辰", "丁嘉琪", "沈浩铭", "姜语汐", "范子昂", "汪思涵",
];

const academicTeacherNames = ["王建国", "李秀英", "张伟", "刘敏", "陈磊", "杨静", "赵强", "黄丽", "周勇", "吴芳", "徐军", "孙艳"];
const artTeacherNames = ["胡雅婷", "朱文博", "高晓雨", "林佳慧", "何志远", "郭美琳", "马晓东", "罗艺宁"];

function studentGrade(index: number) {
  return grades[index % grades.length];
}

async function upsertTeacher(input: { index: number; name: string; subjectTags: string[]; note: string }) {
  const username = `teacher${input.index + 1}`;
  const user = await prisma.user.upsert({
    where: { username },
    update: {
      name: input.name,
      role: "TEACHER",
      isActive: true,
      passwordHash: await bcrypt.hash("local-teacher-password", 10),
    },
    create: {
      username,
      passwordHash: await bcrypt.hash("local-teacher-password", 10),
      name: input.name,
      role: "TEACHER",
    },
  });

  await prisma.teacher.upsert({
    where: { userId: user.id },
    update: {
      name: input.name,
      phone: `139${String(10000000 + input.index).slice(1)}`,
      subjectTags: input.subjectTags,
      note: input.note,
      status: "ACTIVE",
      isActive: true,
      archivedAt: null,
    },
    create: {
      userId: user.id,
      name: input.name,
      phone: `139${String(10000000 + input.index).slice(1)}`,
      subjectTags: input.subjectTags,
      note: input.note,
    },
  });
}

async function main() {
  for (let index = 0; index < 20; index += 1) {
    await prisma.classroom.upsert({
      where: { id: `test-room-${String(index + 1).padStart(2, "0")}` },
      update: {
        name: `教室 ${String(index + 1).padStart(2, "0")}`,
        location: "测试教室",
        isActive: true,
      },
      create: {
        id: `test-room-${String(index + 1).padStart(2, "0")}`,
        name: `教室 ${String(index + 1).padStart(2, "0")}`,
        location: "测试教室",
      },
    });
  }

  for (let index = 0; index < studentNames.length; index += 1) {
    await prisma.student.upsert({
      where: { id: `test-student-${String(index + 1).padStart(2, "0")}` },
      update: {
        name: studentNames[index],
        age: 5 + (index % 10),
        grade: studentGrade(index),
        subjectTags: allSubjects,
        status: "ACTIVE",
        archivedAt: null,
      },
      create: {
        id: `test-student-${String(index + 1).padStart(2, "0")}`,
        name: studentNames[index],
        age: 5 + (index % 10),
        grade: studentGrade(index),
        subjectTags: allSubjects,
        parentPhone: `138${String(10000000 + index + 1).slice(1)}`,
        note: "测试学生",
      },
    });
  }

  let teacherIndex = 1;
  for (const name of academicTeacherNames) {
    await upsertTeacher({ index: teacherIndex, name, subjectTags: academicSubjects, note: "权限: 学科类" });
    teacherIndex += 1;
  }
  for (const name of artTeacherNames) {
    await upsertTeacher({ index: teacherIndex, name, subjectTags: artSubjects, note: "权限: 艺术类" });
    teacherIndex += 1;
  }
  for (const grade of grades) {
    await upsertTeacher({
      index: teacherIndex,
      name: `${grade}托管老师`,
      subjectTags: ["托管"],
      note: `权限: 托管; 年级: ${grade}`,
    });
    teacherIndex += 1;
  }

  console.log("Seed fill completed: 50 students, 31 teachers, 20 classrooms.");
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

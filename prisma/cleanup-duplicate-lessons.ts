import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function lessonKey(lesson: {
  lessonDate: Date;
  startTime: Date;
  endTime: Date;
  classId: string;
  teacherId: string;
}) {
  return [
    lesson.lessonDate.toISOString().slice(0, 10),
    lesson.startTime.toISOString(),
    lesson.endTime.toISOString(),
    lesson.classId,
    lesson.teacherId,
  ].join("|");
}

async function main() {
  const lessons = await prisma.lessonSession.findMany({
    include: {
      attendanceRecords: true,
      photos: true,
    },
    orderBy: [{ lessonDate: "asc" }, { startTime: "asc" }, { createdAt: "asc" }],
  });

  const groups = new Map<string, typeof lessons>();
  for (const lesson of lessons) {
    const key = lessonKey(lesson);
    groups.set(key, [...(groups.get(key) ?? []), lesson]);
  }

  let deleted = 0;
  let skipped = 0;

  for (const group of groups.values()) {
    if (group.length <= 1) continue;

    const keeper =
      group.find((lesson) => lesson.status === "SUBMITTED") ??
      group.find((lesson) => lesson.attendanceRecords.length > 0 || lesson.photos.length > 0) ??
      group[0];

    for (const lesson of group) {
      if (lesson.id === keeper.id) continue;
      if (lesson.status === "SUBMITTED" || lesson.attendanceRecords.length > 0) {
        skipped += 1;
        continue;
      }
      await prisma.attendancePhoto.deleteMany({ where: { lessonSessionId: lesson.id } });
      await prisma.lessonSession.delete({ where: { id: lesson.id } });
      deleted += 1;
    }
  }

  console.log(`Duplicate lesson cleanup completed. Deleted: ${deleted}, skipped with data: ${skipped}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

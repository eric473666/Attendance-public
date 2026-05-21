CREATE UNIQUE INDEX `unique_lesson_slot`
  ON `LessonSession`(`classId`, `teacherId`, `lessonDate`, `startTime`, `endTime`);

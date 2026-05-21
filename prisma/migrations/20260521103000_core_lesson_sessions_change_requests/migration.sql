-- Extend roles for the future parent portal.
ALTER TABLE `User` MODIFY `role` ENUM('ADMIN', 'TEACHER', 'PARENT') NOT NULL;

-- Course plans are now managed by total lesson count.
ALTER TABLE `TeachingClass` ADD COLUMN `totalLessons` INTEGER NULL;

CREATE TABLE `ParentStudent` (
  `id` VARCHAR(191) NOT NULL,
  `parentId` VARCHAR(191) NOT NULL,
  `studentId` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `ParentStudent_parentId_studentId_key`(`parentId`, `studentId`),
  INDEX `ParentStudent_studentId_idx`(`studentId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Lesson` (
  `id` VARCHAR(191) NOT NULL,
  `classId` VARCHAR(191) NOT NULL,
  `lessonNo` INTEGER NOT NULL,
  `plannedDate` DATE NULL,
  `plannedStartTime` DATETIME(3) NULL,
  `plannedEndTime` DATETIME(3) NULL,
  `defaultTeacherId` VARCHAR(191) NULL,
  `defaultClassroomId` VARCHAR(191) NULL,
  `status` ENUM('PLANNED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PLANNED',
  `note` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  UNIQUE INDEX `Lesson_classId_lessonNo_key`(`classId`, `lessonNo`),
  INDEX `Lesson_plannedDate_idx`(`plannedDate`),
  INDEX `Lesson_defaultTeacherId_idx`(`defaultTeacherId`),
  INDEX `Lesson_defaultClassroomId_idx`(`defaultClassroomId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `LessonSession`
  ADD COLUMN `lessonId` VARCHAR(191) NULL,
  ADD COLUMN `sessionNo` INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN `sessionType` ENUM('REGULAR', 'EXTRA', 'MAKEUP', 'SPLIT') NOT NULL DEFAULT 'REGULAR',
  ADD COLUMN `changeRequestId` VARCHAR(191) NULL;

CREATE TABLE `LessonChangeRequest` (
  `id` VARCHAR(191) NOT NULL,
  `type` ENUM('RESCHEDULE', 'EXTRA_LESSON', 'MAKEUP_SESSION', 'SPLIT_SESSION', 'CANCEL_SESSION') NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `classId` VARCHAR(191) NULL,
  `lessonId` VARCHAR(191) NULL,
  `lessonSessionId` VARCHAR(191) NULL,
  `requestedById` VARCHAR(191) NOT NULL,
  `reviewedById` VARCHAR(191) NULL,
  `reason` TEXT NULL,
  `requestNote` TEXT NULL,
  `reviewNote` TEXT NULL,
  `payloadJson` JSON NULL,
  `approvedPayloadJson` JSON NULL,
  `requestedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `reviewedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,

  INDEX `LessonChangeRequest_status_idx`(`status`),
  INDEX `LessonChangeRequest_type_idx`(`type`),
  INDEX `LessonChangeRequest_classId_idx`(`classId`),
  INDEX `LessonChangeRequest_lessonId_idx`(`lessonId`),
  INDEX `LessonChangeRequest_lessonSessionId_idx`(`lessonSessionId`),
  INDEX `LessonChangeRequest_requestedById_idx`(`requestedById`),
  INDEX `LessonChangeRequest_reviewedById_idx`(`reviewedById`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE INDEX `LessonSession_lessonId_idx` ON `LessonSession`(`lessonId`);
CREATE INDEX `LessonSession_changeRequestId_idx` ON `LessonSession`(`changeRequestId`);
CREATE UNIQUE INDEX `LessonSession_lessonId_sessionNo_key` ON `LessonSession`(`lessonId`, `sessionNo`);

ALTER TABLE `ParentStudent`
  ADD CONSTRAINT `ParentStudent_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `ParentStudent_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `Lesson`
  ADD CONSTRAINT `Lesson_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `TeachingClass`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `Lesson_defaultTeacherId_fkey` FOREIGN KEY (`defaultTeacherId`) REFERENCES `Teacher`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `Lesson_defaultClassroomId_fkey` FOREIGN KEY (`defaultClassroomId`) REFERENCES `Classroom`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `LessonChangeRequest`
  ADD CONSTRAINT `LessonChangeRequest_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `TeachingClass`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `LessonChangeRequest_lessonId_fkey` FOREIGN KEY (`lessonId`) REFERENCES `Lesson`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `LessonChangeRequest_lessonSessionId_fkey` FOREIGN KEY (`lessonSessionId`) REFERENCES `LessonSession`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `LessonChangeRequest_requestedById_fkey` FOREIGN KEY (`requestedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `LessonChangeRequest_reviewedById_fkey` FOREIGN KEY (`reviewedById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `LessonSession`
  ADD CONSTRAINT `LessonSession_lessonId_fkey` FOREIGN KEY (`lessonId`) REFERENCES `Lesson`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `LessonSession_changeRequestId_fkey` FOREIGN KEY (`changeRequestId`) REFERENCES `LessonChangeRequest`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

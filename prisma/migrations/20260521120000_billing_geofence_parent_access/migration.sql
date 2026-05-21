ALTER TABLE `Classroom` ADD COLUMN `campusId` VARCHAR(191) NULL;

CREATE TABLE `Campus` (
  `id` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `latitude` DOUBLE NULL,
  `longitude` DOUBLE NULL,
  `allowedRadiusMeters` INTEGER NOT NULL DEFAULT 500,
  `note` TEXT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `LessonSession`
  ADD COLUMN `submitIp` VARCHAR(191) NULL,
  ADD COLUMN `submitUserAgent` TEXT NULL,
  ADD COLUMN `submitLatitude` DOUBLE NULL,
  ADD COLUMN `submitLongitude` DOUBLE NULL,
  ADD COLUMN `locationDistanceMeters` DOUBLE NULL,
  ADD COLUMN `locationFlag` ENUM('NOT_PROVIDED', 'NORMAL', 'ABNORMAL') NOT NULL DEFAULT 'NOT_PROVIDED';

CREATE TABLE `LessonPackage` (
  `id` VARCHAR(191) NOT NULL,
  `studentId` VARCHAR(191) NOT NULL,
  `classId` VARCHAR(191) NULL,
  `subjectTag` VARCHAR(191) NULL,
  `purchasedLessons` DOUBLE NOT NULL,
  `giftedLessons` DOUBLE NOT NULL DEFAULT 0,
  `totalLessons` DOUBLE NOT NULL,
  `amountPaid` DOUBLE NOT NULL DEFAULT 0,
  `unitPrice` DOUBLE NOT NULL DEFAULT 0,
  `remainingLessons` DOUBLE NOT NULL,
  `validUntil` DATE NULL,
  `note` TEXT NULL,
  `sourceType` ENUM('NORMAL', 'OPENING_BALANCE', 'GIFT') NOT NULL DEFAULT 'NORMAL',
  `originalPurchasedLessons` DOUBLE NULL,
  `preSystemConsumedLessons` DOUBLE NULL,
  `createdById` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  INDEX `LessonPackage_studentId_idx`(`studentId`),
  INDEX `LessonPackage_classId_idx`(`classId`),
  INDEX `LessonPackage_subjectTag_idx`(`subjectTag`),
  INDEX `LessonPackage_sourceType_idx`(`sourceType`),
  INDEX `LessonPackage_createdById_idx`(`createdById`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `LessonConsumptionLedger` (
  `id` VARCHAR(191) NOT NULL,
  `studentId` VARCHAR(191) NOT NULL,
  `lessonSessionId` VARCHAR(191) NULL,
  `packageId` VARCHAR(191) NULL,
  `quantity` DOUBLE NOT NULL,
  `type` ENUM('CONSUME', 'TRIAL', 'OPENING_CONSUME', 'MANUAL_ADJUST', 'UNALLOCATED_CONSUME') NOT NULL,
  `reason` TEXT NULL,
  `operatorId` VARCHAR(191) NULL,
  `exportBatchId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `LessonConsumptionLedger_studentId_idx`(`studentId`),
  INDEX `LessonConsumptionLedger_lessonSessionId_idx`(`lessonSessionId`),
  INDEX `LessonConsumptionLedger_packageId_idx`(`packageId`),
  INDEX `LessonConsumptionLedger_type_idx`(`type`),
  INDEX `LessonConsumptionLedger_operatorId_idx`(`operatorId`),
  INDEX `LessonConsumptionLedger_exportBatchId_idx`(`exportBatchId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE INDEX `Classroom_campusId_idx` ON `Classroom`(`campusId`);

ALTER TABLE `Classroom`
  ADD CONSTRAINT `Classroom_campusId_fkey` FOREIGN KEY (`campusId`) REFERENCES `Campus`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `LessonPackage`
  ADD CONSTRAINT `LessonPackage_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `LessonPackage_classId_fkey` FOREIGN KEY (`classId`) REFERENCES `TeachingClass`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `LessonPackage_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `LessonConsumptionLedger`
  ADD CONSTRAINT `LessonConsumptionLedger_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `Student`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `LessonConsumptionLedger_lessonSessionId_fkey` FOREIGN KEY (`lessonSessionId`) REFERENCES `LessonSession`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `LessonConsumptionLedger_packageId_fkey` FOREIGN KEY (`packageId`) REFERENCES `LessonPackage`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `LessonConsumptionLedger_operatorId_fkey` FOREIGN KEY (`operatorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

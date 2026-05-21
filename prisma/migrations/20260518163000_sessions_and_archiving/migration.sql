CREATE TABLE `Session` (
  `id` VARCHAR(191) NOT NULL,
  `tokenHash` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

  UNIQUE INDEX `Session_tokenHash_key`(`tokenHash`),
  INDEX `Session_userId_idx`(`userId`),
  INDEX `Session_expiresAt_idx`(`expiresAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `Session`
  ADD CONSTRAINT `Session_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `User`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `Student`
  MODIFY `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN `archivedAt` DATETIME(3) NULL;

UPDATE `Student`
SET `status` = 'ARCHIVED', `archivedAt` = COALESCE(`archivedAt`, CURRENT_TIMESTAMP(3))
WHERE `status` = 'PAUSED';

ALTER TABLE `Teacher`
  ADD COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN `archivedAt` DATETIME(3) NULL;

UPDATE `Teacher`
SET `status` = CASE WHEN `isActive` = 1 THEN 'ACTIVE' ELSE 'ARCHIVED' END,
    `archivedAt` = CASE WHEN `isActive` = 1 THEN NULL ELSE CURRENT_TIMESTAMP(3) END;

ALTER TABLE `TeachingClass`
  ADD COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN `archivedAt` DATETIME(3) NULL;

UPDATE `TeachingClass`
SET `status` = CASE WHEN `isActive` = 1 THEN 'ACTIVE' ELSE 'ARCHIVED' END,
    `archivedAt` = CASE WHEN `isActive` = 1 THEN NULL ELSE CURRENT_TIMESTAMP(3) END;

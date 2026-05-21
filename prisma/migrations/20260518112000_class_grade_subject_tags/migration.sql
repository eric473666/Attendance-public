ALTER TABLE `TeachingClass`
  ADD COLUMN `gradeTag` VARCHAR(191) NULL,
  ADD COLUMN `subjectTag` VARCHAR(191) NULL;

CREATE INDEX `TeachingClass_gradeTag_idx` ON `TeachingClass`(`gradeTag`);
CREATE INDEX `TeachingClass_subjectTag_idx` ON `TeachingClass`(`subjectTag`);

UPDATE `TeachingClass`
SET `gradeTag` = '三年级',
    `subjectTag` = '数学',
    `name` = '三年级数学班'
WHERE `name` LIKE '%三年级%'
  AND `name` LIKE '%数学%';

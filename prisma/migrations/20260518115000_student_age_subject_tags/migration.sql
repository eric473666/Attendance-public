ALTER TABLE `Student`
  ADD COLUMN `age` INTEGER NULL,
  ADD COLUMN `subjectTags` JSON NULL;

CREATE INDEX `Student_age_idx` ON `Student`(`age`);
CREATE INDEX `Student_grade_idx` ON `Student`(`grade`);

UPDATE `Student`
SET `age` = 9,
    `subjectTags` = JSON_ARRAY('数学')
WHERE `grade` = '三年级'
  AND `age` IS NULL;

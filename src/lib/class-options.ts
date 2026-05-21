export const CLASS_GRADE_OPTIONS = [
  "学前",
  "一年级",
  "二年级",
  "三年级",
  "四年级",
  "五年级",
  "六年级",
  "七年级",
  "八年级",
  "九年级",
  "小升初",
] as const;

export const CLASS_SUBJECT_OPTIONS = [
  "语文",
  "数学",
  "英语",
  "物理",
  "化学",
  "生物",
  "书法",
  "美术",
  "围棋",
  "小主持",
  "托管",
] as const;

export function buildClassName(grade: string, subject: string) {
  return `${grade}${subject}班`;
}

export const STUDENT_AGE_OPTIONS = Array.from({ length: 16 }, (_, index) => index + 3);

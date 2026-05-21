export type StudentImportRow = {
  name: string;
  age?: number | null;
  grade?: string | null;
  subjectTags?: string[];
  parentPhone?: string | null;
  note?: string | null;
};

const headerNames = new Set(["姓名", "学生姓名", "name"]);

export function parseStudentImportText(text: string): StudentImportRow[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(splitImportLine)
    .filter((columns, index) => {
      if (index !== 0) return true;
      return !headerNames.has(columns[0]?.trim().toLowerCase());
    })
    .map(([name, age, grade, subjects, parentPhone, note]) => ({
      name: name?.trim() ?? "",
      age: normalizeAge(age),
      grade: normalizeOptional(grade),
      subjectTags: normalizeSubjects(subjects),
      parentPhone: normalizeOptional(parentPhone),
      note: normalizeOptional(note),
    }))
    .filter((row) => row.name.length > 0);
}

function splitImportLine(line: string) {
  if (line.includes("\t")) return line.split("\t");
  return line.split(",");
}

function normalizeOptional(value?: string) {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function normalizeAge(value?: string) {
  const age = Number(value?.trim());
  return Number.isInteger(age) && age > 0 ? age : null;
}

function normalizeSubjects(value?: string) {
  return (value ?? "")
    .split(/[、，,]/)
    .map((subject) => subject.trim())
    .filter(Boolean);
}

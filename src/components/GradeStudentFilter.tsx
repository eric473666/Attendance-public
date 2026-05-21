"use client";

import { useMemo, useState } from "react";

type StudentOption = {
  id: string;
  name: string;
  grade: string | null;
};

export function GradeStudentFilter({
  students,
  grades,
  initialGrade = "",
  initialStudent = "",
}: {
  students: StudentOption[];
  grades: readonly string[];
  initialGrade?: string;
  initialStudent?: string;
}) {
  const [grade, setGrade] = useState(initialGrade);
  const [student, setStudent] = useState(initialStudent);
  const filteredStudents = useMemo(
    () => students.filter((item) => !grade || item.grade === grade),
    [grade, students],
  );

  function onGradeChange(nextGrade: string) {
    setGrade(nextGrade);
    const selectedStudent = students.find((item) => item.id === student);
    if (selectedStudent && nextGrade && selectedStudent.grade !== nextGrade) {
      setStudent("");
    }
  }

  return (
    <>
      <div className="form-row">
        <label>年级</label>
        <select className="select" name="grade" value={grade} onChange={(event) => onGradeChange(event.target.value)}>
          <option value="">全部年级</option>
          {grades.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      <div className="form-row">
        <label>学生</label>
        <select className="select" name="student" value={student} onChange={(event) => setStudent(event.target.value)}>
          <option value="">全部学生</option>
          {filteredStudents.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
    </>
  );
}

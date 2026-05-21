"use client";

import { useMemo, useState } from "react";

type StudentOption = {
  id: string;
  name: string;
  grade: string | null;
};

export function ClassStudentPicker({
  students,
  gradeOptions,
  initialSelectedIds = [],
}: {
  students: StudentOption[];
  gradeOptions: readonly string[];
  initialSelectedIds?: string[];
}) {
  const [open, setOpen] = useState(false);
  const [grade, setGrade] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(initialSelectedIds));

  const filteredStudents = useMemo(() => {
    if (grade === "ALL") return students;
    return students.filter((student) => student.grade === grade);
  }, [grade, students]);

  function toggleStudent(studentId: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  }

  return (
    <div className="student-picker">
      <button className="btn secondary" type="button" onClick={() => setOpen((value) => !value)}>
        {open ? "收起学生选择" : "选择学生"}（已选 {selectedIds.size} 人）
      </button>
      {Array.from(selectedIds).map((studentId) => (
        <input key={studentId} type="hidden" name="studentIds" value={studentId} />
      ))}
      {open ? (
        <div className="student-picker-panel">
          <div className="student-picker-filters">
            <select className="select" value={grade} onChange={(event) => setGrade(event.target.value)}>
              <option value="ALL">全部年级</option>
              {gradeOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <button className="btn secondary" type="button" onClick={() => setSelectedIds(new Set())}>
              清空选择
            </button>
          </div>
          <div className="student-picker-list">
            {filteredStudents.map((student) => (
              <label key={student.id} className="student-picker-item">
                <input type="checkbox" checked={selectedIds.has(student.id)} onChange={() => toggleStudent(student.id)} />
                <span>{student.name}</span>
                <small>{student.grade ?? "未填年级"}</small>
              </label>
            ))}
            {filteredStudents.length === 0 ? <p className="subtle">当前筛选条件下没有学生</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

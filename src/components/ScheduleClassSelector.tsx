"use client";

import { useMemo, useState } from "react";

type ClassOption = {
  id: string;
  name: string;
  gradeTag: string | null;
  subjectTag: string | null;
};

export function ScheduleClassSelector({
  classes,
  grades,
  subjects,
  initialClassId = "",
}: {
  classes: ClassOption[];
  grades: readonly string[];
  subjects: readonly string[];
  initialClassId?: string;
}) {
  const initialClass = classes.find((item) => item.id === initialClassId);
  const [grade, setGrade] = useState(initialClass?.gradeTag ?? "");
  const [subject, setSubject] = useState(initialClass?.subjectTag ?? "");
  const [classId, setClassId] = useState(initialClassId || classes[0]?.id || "");

  const filteredClasses = useMemo(
    () => classes.filter((item) => (!grade || item.gradeTag === grade) && (!subject || item.subjectTag === subject)),
    [classes, grade, subject],
  );

  function updateFilters(nextGrade: string, nextSubject: string) {
    const nextClasses = classes.filter((item) => (!nextGrade || item.gradeTag === nextGrade) && (!nextSubject || item.subjectTag === nextSubject));
    if (!nextClasses.some((item) => item.id === classId)) {
      setClassId(nextClasses[0]?.id ?? "");
    }
  }

  return (
    <>
      <div className="form-row">
        <label>年级</label>
        <select
          className="select"
          value={grade}
          onChange={(event) => {
            const nextGrade = event.target.value;
            setGrade(nextGrade);
            updateFilters(nextGrade, subject);
          }}
        >
          <option value="">全部年级</option>
          {grades.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      <div className="form-row">
        <label>课程</label>
        <select
          className="select"
          value={subject}
          onChange={(event) => {
            const nextSubject = event.target.value;
            setSubject(nextSubject);
            updateFilters(grade, nextSubject);
          }}
        >
          <option value="">全部课程</option>
          {subjects.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      <div className="form-row">
        <label>班级</label>
        <select className="select" name="classId" value={classId} onChange={(event) => setClassId(event.target.value)} required>
          {filteredClasses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
    </>
  );
}

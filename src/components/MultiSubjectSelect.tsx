"use client";

import { useMemo, useState } from "react";

export function MultiSubjectSelect({ subjects, defaultSelected = [] }: { subjects: readonly string[]; defaultSelected?: string[] }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set(defaultSelected));

  const label = useMemo(() => {
    if (selected.size === 0) return "请选择学科";
    return Array.from(selected).join("、");
  }, [selected]);

  function toggle(subject: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(subject)) next.delete(subject);
      else next.add(subject);
      return next;
    });
  }

  return (
    <div className="multi-select">
      <button className="select multi-select-button" type="button" onClick={() => setOpen((value) => !value)}>
        <span>{label}</span>
        <span>▾</span>
      </button>
      {Array.from(selected).map((subject) => (
        <input key={subject} type="hidden" name="subjectTags" value={subject} />
      ))}
      {open ? (
        <div className="multi-select-menu">
          {subjects.map((subject) => (
            <label key={subject} className="multi-select-option">
              <input type="checkbox" checked={selected.has(subject)} onChange={() => toggle(subject)} />
              {subject}
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}

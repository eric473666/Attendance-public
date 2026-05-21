"use client";

import { useState } from "react";

type FilterOption = {
  id: string;
  name: string;
};

export function AdminScheduleFilter({
  view,
  classroom,
  teacher,
  classrooms,
  teachers,
}: {
  view: "classroom" | "teacher";
  classroom?: string;
  teacher?: string;
  classrooms: FilterOption[];
  teachers: FilterOption[];
}) {
  const [selectedView, setSelectedView] = useState(view);

  return (
    <form className="toolbar admin-filter-toolbar">
      <div className="form-row">
        <label>查看方式</label>
        <select className="select" name="view" value={selectedView} onChange={(event) => setSelectedView(event.target.value as "classroom" | "teacher")}>
          <option value="classroom">按教室</option>
          <option value="teacher">按老师</option>
        </select>
      </div>
      {selectedView === "classroom" ? (
        <div className="form-row">
          <label>教室</label>
          <select className="select" name="classroom" defaultValue={classroom ?? ""}>
            <option value="">全部教室</option>
            {classrooms.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </div>
      ) : null}
      {selectedView === "teacher" ? (
        <div className="form-row">
          <label>老师</label>
          <select className="select" name="teacher" defaultValue={teacher ?? ""}>
            <option value="">全部老师</option>
            {teachers.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </div>
      ) : null}
      <button className="btn" type="submit">筛选</button>
    </form>
  );
}

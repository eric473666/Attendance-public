"use client";

import { useState } from "react";

type DayTime = {
  weekday: number;
  startTime: string;
  endTime: string;
};

export function ScheduleTimeFields({
  weekdays,
  defaultStartTime,
  defaultEndTime,
  dayTimes,
}: {
  weekdays: string[];
  defaultStartTime: string;
  defaultEndTime: string;
  dayTimes: DayTime[];
}) {
  const hasDifferentTimes = dayTimes.some((item) => item.startTime !== defaultStartTime || item.endTime !== defaultEndTime);
  const [useUnifiedTime, setUseUnifiedTime] = useState(!hasDifferentTimes);

  const valueForDay = (weekday: number, field: "startTime" | "endTime") => {
    return dayTimes.find((item) => item.weekday === weekday)?.[field] ?? "";
  };

  return (
    <>
      <div className="form-row schedule-time-mode">
        <label>时间设置</label>
        <div className="segmented-control">
          <label>
            <input type="radio" name="timeMode" value="unified" checked={useUnifiedTime} onChange={() => setUseUnifiedTime(true)} />
            <span>统一时间</span>
          </label>
          <label>
            <input type="radio" name="timeMode" value="separate" checked={!useUnifiedTime} onChange={() => setUseUnifiedTime(false)} />
            <span>各星期不同</span>
          </label>
        </div>
      </div>

      {useUnifiedTime ? (
        <>
          <div className="form-row"><label>统一开始时间</label><input className="input" type="time" name="startTime" defaultValue={defaultStartTime} /></div>
          <div className="form-row"><label>统一结束时间</label><input className="input" type="time" name="endTime" defaultValue={defaultEndTime} /></div>
        </>
      ) : (
        <>
          <input type="hidden" name="startTime" value={defaultStartTime} />
          <input type="hidden" name="endTime" value={defaultEndTime} />
          <details className="form-row schedule-day-times" open>
            <summary>各星期单独时间</summary>
            <div className="weekday-time-grid">
              {weekdays.map((label, index) => {
                const weekday = index + 1;
                return (
                  <div className="weekday-time-row" key={label}>
                    <strong>{label}</strong>
                    <input className="input" type="time" name={`startTime_${weekday}`} defaultValue={valueForDay(weekday, "startTime") || defaultStartTime} />
                    <input className="input" type="time" name={`endTime_${weekday}`} defaultValue={valueForDay(weekday, "endTime") || defaultEndTime} />
                  </div>
                );
              })}
            </div>
          </details>
        </>
      )}
    </>
  );
}

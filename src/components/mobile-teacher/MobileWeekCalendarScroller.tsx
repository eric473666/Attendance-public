"use client";

import { useEffect, useRef } from "react";

export function MobileWeekCalendarScroller({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scroller = ref.current;
    const today = scroller?.querySelector<HTMLElement>("[data-week-today='true']");
    if (!scroller || !today) return;

    const target = today.offsetLeft - scroller.clientWidth * 0.32;
    const max = scroller.scrollWidth - scroller.clientWidth;
    scroller.scrollLeft = Math.max(0, Math.min(target, max));
  }, []);

  return (
    <div className="mobile-week-calendar-scroll" ref={ref}>
      {children}
    </div>
  );
}


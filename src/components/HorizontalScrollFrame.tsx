"use client";

import { useEffect, useRef } from "react";

export function HorizontalScrollFrame({
  children,
  className,
  focusSelector,
}: {
  children: React.ReactNode;
  className: string;
  focusSelector?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!focusSelector) return;

    const frame = frameRef.current;
    const target = frame?.querySelector<HTMLElement>(focusSelector);
    if (!frame || !target) return;

    const scrollToTarget = () => {
      const maxScrollLeft = frame.scrollWidth - frame.clientWidth;
      frame.scrollLeft = Math.max(0, Math.min(target.offsetLeft, maxScrollLeft));
    };

    const frameId = requestAnimationFrame(scrollToTarget);
    return () => cancelAnimationFrame(frameId);
  }, [focusSelector]);

  return (
    <div className={className} ref={frameRef}>
      {children}
    </div>
  );
}

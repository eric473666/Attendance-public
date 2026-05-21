"use client";

export default function TeacherAppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mobile-error-state">
      <strong>页面加载失败</strong>
      <span>请检查网络后重试。</span>
      <button type="button" onClick={reset}>重新加载</button>
    </div>
  );
}


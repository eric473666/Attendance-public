"use client";

export function AttendanceQuickActions({ formId }: { formId: string }) {
  function setAllPresent() {
    const form = document.getElementById(formId);
    if (!form) return;
    form.querySelectorAll<HTMLInputElement>('input[data-attendance-status="PRESENT"]').forEach((input) => {
      input.checked = true;
    });
  }

  function clearAll() {
    const form = document.getElementById(formId);
    if (!form) return;
    form.querySelectorAll<HTMLInputElement>("input[data-attendance-status]").forEach((input) => {
      input.checked = false;
    });
  }

  return (
    <div className="attendance-toolbar">
      <div>
        <h2>学生名单</h2>
        <span className="subtle">默认到课，可按需快速调整</span>
      </div>
      <div className="attendance-toolbar-actions">
        <button className="btn secondary compact" type="button" onClick={setAllPresent}>
          一键全勤
        </button>
        <button className="btn ghost compact" type="button" onClick={clearAll}>
          清空所有选项
        </button>
      </div>
    </div>
  );
}

export function AttendanceSubmitButton({
  formId,
  existingPhotoCount,
  confirmBeforeSubmit = false,
  confirmMessage = "确认保存本次修改？",
  children,
}: {
  formId: string;
  existingPhotoCount: number;
  confirmBeforeSubmit?: boolean;
  confirmMessage?: string;
  children: React.ReactNode;
}) {
  function submit(event: React.MouseEvent<HTMLButtonElement>) {
    if (existingPhotoCount < 1) {
      event.preventDefault();
      window.alert("请先上传至少 1 张课堂照片，再提交考勤。");
      return;
    }

    const form = document.getElementById(formId);
    const studentIds = Array.from(form?.querySelectorAll<HTMLInputElement>('input[name="studentId"]') ?? []).map((input) => input.value);
    const hasMissingStatus = studentIds.some((studentId) => !form?.querySelector<HTMLInputElement>(`input[name="status-${studentId}"]:checked`));
    if (hasMissingStatus) {
      event.preventDefault();
      window.alert("请确认每位学生都有考勤状态。");
      return;
    }

    if (confirmBeforeSubmit && !window.confirm(confirmMessage)) {
      event.preventDefault();
    }
  }

  return (
    <button className="btn full" type="submit" onClick={submit}>
      {children}
    </button>
  );
}

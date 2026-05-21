"use client";

import { useState } from "react";

function getForm(formId: string) {
  return document.getElementById(formId) as HTMLFormElement | null;
}

export function MobileMarkAllPresentButton({ formId }: { formId: string }) {
  function setAllPresent() {
    getForm(formId)?.querySelectorAll<HTMLInputElement>('input[value="PRESENT"]').forEach((input) => {
      input.checked = true;
    });
  }

  return (
    <button className="mobile-mark-all-button" type="button" onClick={setAllPresent}>
      一键全勤
    </button>
  );
}

export function MobileAttendanceSubmitButton({
  formId,
  existingPhotoCount,
  submitLabel,
}: {
  formId: string;
  existingPhotoCount: number;
  submitLabel: string;
}) {
  const [submitting, setSubmitting] = useState(false);

  function validateBeforeSubmit(event: React.MouseEvent<HTMLButtonElement>) {
    const form = getForm(formId);
    if (!form) return;

    const selectedFiles = Array.from(form.querySelectorAll<HTMLInputElement>('input[type="file"]')).reduce(
      (sum, input) => sum + (input.files?.length ?? 0),
      0,
    );
    const visiblePhotoCount = document.querySelectorAll(".photo-picker .photo-slot.filled").length;
    if (Math.max(existingPhotoCount, visiblePhotoCount) + selectedFiles < 1) {
      event.preventDefault();
      window.alert("请先上传至少 1 张课堂照片。");
      return;
    }

    const studentIds = Array.from(form.querySelectorAll<HTMLInputElement>('input[name="studentId"]')).map((input) => input.value);
    const missing = studentIds.some((studentId) => !form.querySelector<HTMLInputElement>(`input[name="status-${studentId}"]:checked`));
    if (missing) {
      event.preventDefault();
      window.alert("请确认每位学生都有考勤状态。");
      return;
    }

    setSubmitting(true);
  }

  return (
    <button type="submit" form={formId} onClick={validateBeforeSubmit} disabled={submitting}>
      {submitting ? "提交中..." : submitLabel}
    </button>
  );
}


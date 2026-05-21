"use client";

import { useRef, useState } from "react";

export function ConfirmSubmitButton({
  action,
  children = "删除",
  title = "确认删除？",
  description = "删除后相关数据将从系统中移除，此操作需要谨慎确认。",
}: {
  action: string;
  children?: React.ReactNode;
  title?: string;
  description?: string;
}) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <>
      <form ref={formRef} action={action} method="post" />
      <button className="table-link-btn danger-link" type="button" onClick={() => setOpen(true)}>
        {children}
      </button>
      {open ? (
        <div className="modal-backdrop" role="presentation">
          <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title">
            <h2 id="delete-title">{title}</h2>
            <p>{description}</p>
            <div className="confirm-actions">
              <button className="btn secondary" type="button" onClick={() => setOpen(false)}>
                取消
              </button>
              <button className="btn danger" type="button" onClick={() => formRef.current?.requestSubmit()}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

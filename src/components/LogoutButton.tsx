"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";

export function LogoutButton() {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  function submitLogout() {
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <form ref={formRef} action="/api/auth/logout" method="post" />
      <button type="button" onClick={() => setOpen(true)}>
        退出登录
      </button>
      {open ? createPortal(
        <div className="modal-backdrop" role="presentation">
          <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="logout-title">
            <h2 id="logout-title">确认退出登录？</h2>
            <p>退出后将返回登录页，当前账号需要重新输入账号密码后才能继续使用系统。</p>
            <div className="confirm-actions">
              <button className="btn secondary" type="button" onClick={() => setOpen(false)}>
                继续使用
              </button>
              <button className="btn danger" type="button" onClick={submitLogout}>
                确认退出
              </button>
            </div>
          </div>
        </div>,
        document.body
      ) : null}
    </>
  );
}

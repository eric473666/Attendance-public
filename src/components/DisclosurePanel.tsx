"use client";

import { useState } from "react";

export function DisclosurePanel({
  buttonLabel,
  children,
  defaultOpen = false,
}: {
  buttonLabel: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="panel disclosure-panel">
      <button className="btn disclosure-toggle" type="button" onClick={() => setOpen((value) => !value)}>
        {open ? "收起" : buttonLabel}
      </button>
      {open ? <div className="disclosure-body">{children}</div> : null}
    </section>
  );
}

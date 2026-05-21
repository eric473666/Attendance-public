import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export function MobilePageHeader({
  title,
  eyebrow,
  backHref,
  action,
}: {
  title: string;
  eyebrow?: string;
  backHref?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mobile-page-header">
      <div className="mobile-page-title">
        {backHref ? (
          <Link className="mobile-back-link" href={backHref} aria-label="返回">
            <ChevronLeft size={22} strokeWidth={2.4} />
          </Link>
        ) : null}
        <div>
          {eyebrow ? <span>{eyebrow}</span> : null}
          <h1>{title}</h1>
        </div>
      </div>
      {action ? <div className="mobile-page-action">{action}</div> : null}
    </div>
  );
}


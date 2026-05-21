import type { CurrentUser } from "@/lib/auth";
import { ParentBottomTabs } from "@/components/parent-mobile/ParentBottomTabs";

export function ParentShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  return (
    <div className="mobile-teacher-shell parent-shell">
      <header className="mobile-teacher-status">
        <div>
          <span>学生端</span>
          <strong>{user.name}</strong>
        </div>
      </header>
      <main className="mobile-teacher-content">{children}</main>
      <ParentBottomTabs />
    </div>
  );
}

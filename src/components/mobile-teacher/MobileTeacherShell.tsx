import type { CurrentUser } from "@/lib/auth";
import { MobileBottomTabs } from "@/components/mobile-teacher/MobileBottomTabs";

export function MobileTeacherShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  return (
    <div className="mobile-teacher-shell">
      <header className="mobile-teacher-status">
        <div>
          <span>老师端</span>
          <strong>{user.name}</strong>
        </div>
      </header>
      <main className="mobile-teacher-content">{children}</main>
      <MobileBottomTabs />
    </div>
  );
}


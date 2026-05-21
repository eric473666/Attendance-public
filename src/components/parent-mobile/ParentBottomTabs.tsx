"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, UserRound } from "lucide-react";

const tabs = [
  { href: "/parent/app", label: "首页", Icon: Home },
  { href: "/parent/app/records", label: "记录", Icon: CalendarDays },
  { href: "/parent/app/me", label: "我的", Icon: UserRound },
];

export function ParentBottomTabs() {
  const pathname = usePathname();

  return (
    <nav className="mobile-teacher-tabs" aria-label="学生端导航">
      {tabs.map(({ href, label, Icon }) => {
        const isActive = pathname === href || (href !== "/parent/app" && pathname.startsWith(`${href}/`));
        return (
          <Link className={isActive ? "active" : ""} href={href} key={href} aria-current={isActive ? "page" : undefined}>
            <Icon size={22} strokeWidth={2.35} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, ClipboardList, Home, UserRound } from "lucide-react";

const tabs = [
  { href: "/teacher/app", label: "工作台", Icon: Home },
  { href: "/teacher/app/today", label: "课程", Icon: CalendarCheck },
  { href: "/teacher/app/records", label: "记录", Icon: ClipboardList },
  { href: "/teacher/app/me", label: "我的", Icon: UserRound },
];

export function MobileBottomTabs() {
  const pathname = usePathname();

  return (
    <nav className="mobile-teacher-tabs" aria-label="老师端 App 导航">
      {tabs.map(({ href, label, Icon }) => {
        const isActive = pathname === href || (href !== "/teacher/app" && pathname.startsWith(`${href}/`));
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


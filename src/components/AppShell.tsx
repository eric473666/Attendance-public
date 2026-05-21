"use client";

import {
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  Coins,
  HandCoins,
  GraduationCap,
  Home,
  LayoutList,
  Settings,
  Users,
  UserRoundCog,
} from "lucide-react";

import { LogoutButton } from "@/components/LogoutButton";
import { NavLink } from "@/components/NavLink";
import type { CurrentUser } from "@/lib/auth";

const adminItems = [
  { label: "首页", href: "/admin/dashboard", Icon: Home },
  { label: "今日考勤", href: "/admin/today", Icon: CalendarCheck },
  { label: "本周课程", href: "/admin/week", Icon: CalendarDays },
  { label: "考勤记录", href: "/admin/attendance", Icon: ClipboardCheck },
  { label: "学生管理", href: "/admin/students", Icon: GraduationCap },
  { label: "老师管理", href: "/admin/teachers", Icon: UserRoundCog },
  { label: "班级管理", href: "/admin/classes", Icon: Users },
  { label: "课程表", href: "/admin/schedules", Icon: LayoutList },
  { label: "课程变更", href: "/admin/change-requests", Icon: ClipboardCheck },
  { label: "课消面板", href: "/admin/billing", Icon: Coins },
  { label: "工资结算", href: "/admin/teacher-settlement", Icon: HandCoins },
  { label: "系统设置", href: "/admin/settings", Icon: Settings },
];

const teacherItems = [
  { label: "今日考勤", href: "/teacher/today", Icon: CalendarCheck },
  { label: "本周课程", href: "/teacher/week", Icon: CalendarDays },
  { label: "考勤记录", href: "/teacher/attendance", Icon: ClipboardCheck },
  { label: "课程变更", href: "/teacher/change-requests", Icon: LayoutList },
];

export function AppShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  const items = user.role === "ADMIN" ? adminItems : teacherItems;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="mobile-topline">
          <div className="brand">培训考勤</div>
          <div className="top-actions">
            <div className="user-card">
              <strong>{user.name}</strong>
              <span>{user.role === "ADMIN" ? "管理员" : user.role === "TEACHER" ? "老师" : "学生"}</span>
            </div>
            <div className="top-logout">
              <LogoutButton />
            </div>
          </div>
        </div>
        <div className="mobile-nav-row">
          <nav className="nav">
            {items.map(({ label, href, Icon }) => (
              <NavLink Icon={Icon} key={href} label={label} href={href} />
            ))}
          </nav>
        </div>
        <div className="sidebar-footer">
          <LogoutButton />
        </div>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}

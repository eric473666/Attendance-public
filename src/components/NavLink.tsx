"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import type { LucideProps } from "lucide-react";

type NavLinkProps = {
  href: string;
  label: string;
  Icon: ComponentType<LucideProps>;
};

export function NavLink({ href, label, Icon }: NavLinkProps) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link className={`nav-link ${isActive ? "active" : ""}`} href={href} aria-current={isActive ? "page" : undefined}>
      <Icon className="nav-icon" size={18} strokeWidth={2.2} />
      <span className="nav-label">{label}</span>
    </Link>
  );
}

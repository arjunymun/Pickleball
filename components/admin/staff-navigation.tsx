"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  CreditCard,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import styles from "./operations.module.css";

const links = [
  { href: "/admin", label: "Court schedule", icon: CalendarDays },
  { href: "/admin/analytics", label: "Analytics & insights", icon: BarChart3 },
  { href: "/admin/customers", label: "Players & attendance", icon: Users },
  { href: "/admin/payments", label: "Payment follow-ups", icon: CreditCard },
  { href: "/admin/settings", label: "Club rules", icon: SlidersHorizontal },
];

export function StaffNavigation() {
  const pathname = usePathname();
  return (
    <nav className={styles.navigation} aria-label="Staff navigation">
      {links.map((link) => {
        const Icon = link.icon;
        const current =
          link.href === "/admin"
            ? pathname === "/admin" || pathname === "/admin/schedule"
            : pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current ? "page" : undefined}
          >
            <Icon size={16} aria-hidden="true" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

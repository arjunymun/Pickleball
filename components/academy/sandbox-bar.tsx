"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { RotateCcw, ShieldCheck, X } from "lucide-react";
import {
  exitSandbox,
  resetSandbox,
  switchSandboxRole,
  useSandboxRole,
} from "@/lib/academy/sandbox-store";
import styles from "./sandbox-bar.module.css";

export function SandboxBar() {
  const role = useSandboxRole();
  const router = useRouter();
  const pathname = usePathname();

  if (!role) return null;

  function openOwnerRoute(href: string) {
    if (role !== "owner") {
      switchSandboxRole("owner");
    }
    router.push(href);
    router.refresh();
  }

  function toggleRole() {
    const next = role === "owner" ? "player" : "owner";
    switchSandboxRole(next);
    router.push(next === "owner" ? "/admin" : "/book");
    router.refresh();
  }

  function handleExit() {
    exitSandbox();
    if (pathname.startsWith("/admin")) {
      router.push("/");
    }
    router.refresh();
  }

  return (
    <div className={styles.bar} role="region" aria-label="Interactive demo controls">
      <div className={styles.inner}>
        <div className={styles.identity}>
          <span className={styles.pill}>
            <ShieldCheck size={13} />
            {role === "owner" ? "Club Owner Demo" : "Player Demo"}
          </span>
          <span className={styles.roleText}>
            {role === "owner"
              ? "Signed in as Arjun Yadav (Owner) · local sample club"
              : "Signed in as Aarav Rawat · local sample club"}
          </span>
        </div>

        <nav className={styles.nav} aria-label="Demo quick links">
          <Link href="/book" className={styles.navLink}>
            Book
          </Link>
          <Link href="/app" className={styles.navLink}>
            Account
          </Link>
          <Link href="/membership" className={styles.navLink}>
            Membership
          </Link>
          <button
            type="button"
            className={styles.navLink}
            style={{ background: "none", border: "none", cursor: "pointer" }}
            onClick={() => openOwnerRoute("/admin")}
          >
            Owner Desk
          </button>
          <button
            type="button"
            className={styles.navLink}
            style={{ background: "none", border: "none", cursor: "pointer" }}
            onClick={() => openOwnerRoute("/admin/analytics")}
          >
            Analytics
          </button>
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.switchBtn}
            onClick={toggleRole}
          >
            {role === "owner" ? "Switch to Player" : "Switch to Owner"}
          </button>
          <button
            type="button"
            className={styles.ghostBtn}
            onClick={resetSandbox}
            title="Reset demo bookings and memberships to initial seed"
          >
            <RotateCcw size={12} style={{ marginRight: 4, verticalAlign: "-1px" }} />
            Reset
          </button>
          <button
            type="button"
            className={styles.ghostBtn}
            onClick={handleExit}
          >
            <X size={12} style={{ marginRight: 3, verticalAlign: "-1px" }} />
            Exit
          </button>
        </div>
      </div>
    </div>
  );
}

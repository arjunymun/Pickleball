"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AcademyBrand } from "@/components/academy/brand";
import {
  getSandboxSignedInUser,
  useSandboxVersion,
} from "@/lib/academy/sandbox-store";
import { useIsClient } from "@/lib/academy/use-is-client";
import styles from "./site-header.module.css";

const links = [
  { href: "/#courts", label: "The courts" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/membership", label: "Membership" },
  { href: "/#visit", label: "Visit us" },
  { href: "/app", label: "My bookings" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const isClient = useIsClient();
  const sandboxVersion = useSandboxVersion();
  const localUser =
    isClient && sandboxVersion >= 0 ? getSandboxSignedInUser() : null;
  const firstName = localUser?.name.trim().split(/\s+/)[0] || "Account";

  const [openPath, setOpenPath] = useState<string | null>(null);
  const menuOpen = openPath === pathname;
  const menuId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenPath(null);
        menuButtonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  function closeMenu() {
    setOpenPath(null);
  }

  return (
    <header className={`academy-header ${styles.header}`}>
      <div
        className={`academy-container academy-header__inner ${styles.inner}`}
      >
        <AcademyBrand />
        <nav
          className={`academy-header__nav ${styles.desktopNav}`}
          aria-label="Main navigation"
        >
          {links.map((link) => {
            const active =
              !link.href.startsWith("/#") &&
              (pathname === link.href || pathname.startsWith(`${link.href}/`));
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className={`academy-header__actions ${styles.desktopActions}`}>
          {localUser ? (
            <Link href="/app" className="academy-button-secondary">
              {firstName}
            </Link>
          ) : (
            <Link href="/sign-in" className="academy-button-secondary">
              Sign in
            </Link>
          )}
          <Link href="/book" className={`academy-button ${styles.bookButton}`}>
            Book a court
          </Link>
        </div>
        <div className={styles.mobileActions}>
          <Link href="/book" className={`academy-button ${styles.bookButton}`}>
            Book a court
          </Link>
          <button
            ref={menuButtonRef}
            className={styles.menuButton}
            type="button"
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() =>
              setOpenPath((current) => (current === pathname ? null : pathname))
            }
          >
            <span className={styles.menuIcon} aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>
      <nav
        id={menuId}
        className={`${styles.mobileNav} ${menuOpen ? styles.mobileNavOpen : ""}`}
        aria-label="Main navigation"
        hidden={!menuOpen}
      >
        <div className={`academy-container ${styles.mobileNavInner}`}>
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={closeMenu}>
              {link.label}
            </Link>
          ))}
          {localUser ? (
            <Link href="/app" onClick={closeMenu}>
              {firstName} ({localUser.email})
            </Link>
          ) : (
            <Link href="/sign-in" onClick={closeMenu}>
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}

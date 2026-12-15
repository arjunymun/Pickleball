import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAcademySession } from "@/lib/academy/server";
import {
  hasValidOwnerCookie,
  OWNER_SESSION_COOKIE,
} from "@/lib/academy/owner-gate";
import { AdminWorkspaceProvider } from "@/components/admin/admin-workspace-context";
import { LockPortalButton } from "@/components/admin/lock-portal-button";
import { OwnerAccessGate } from "@/components/admin/owner-access-gate";
import styles from "@/components/admin/operations.module.css";
import { StaffNavigation } from "@/components/admin/staff-navigation";
import { AcademyBrand } from "@/components/academy/brand";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  let session;
  let sessionError = false;
  try {
    session = await getAcademySession();
  } catch {
    sessionError = true;
  }

  const realStaff =
    session?.configured &&
    session.user &&
    (session.user.role === "owner" || session.user.role === "staff");

  if (realStaff && session?.user) {
    return (
      <AdminWorkspaceProvider mode="live">
        <div className={styles.shell}>
          <header className={styles.staffHeader}>
            <div className={styles.brand}>
              <AcademyBrand />
              <span className={styles.frontDesk}>
                <span className={styles.liveDot} aria-hidden="true" />
                Front desk · 4 courts · IST
              </span>
            </div>
            <div className={styles.staffIdentity}>
              <span>
                {session.user.name}
                <small>{session.user.role}</small>
              </span>
              <Link href="/book" className={styles.headerLink}>
                Book court
              </Link>
              <Link href="/app" className={styles.headerLink}>
                Account
              </Link>
            </div>
          </header>
          <StaffNavigation />
          <main id="main-content" className={styles.main}>
            {session.paymentMode !== "live" && (
              <p className={styles.environment}>
                {session.paymentMode === "test"
                  ? "Payment test mode — gateway charges use test transactions."
                  : "Online payments are not configured. Manual reservations remain clearly labelled."}
              </p>
            )}
            {children}
          </main>
        </div>
      </AdminWorkspaceProvider>
    );
  }

  // When live payment collection is not active, gate operations behind owner cookie
  if (session?.paymentMode !== "live") {
    const cookieStore = await cookies();
    const ownerUnlocked = hasValidOwnerCookie(
      cookieStore.get(OWNER_SESSION_COOKIE)?.value,
    );

    if (!ownerUnlocked) {
      return <OwnerAccessGate />;
    }

    return (
      <AdminWorkspaceProvider mode="local">
        <div className={styles.shell}>
          <header className={styles.staffHeader}>
            <div className={styles.brand}>
              <AcademyBrand />
              <span className={styles.frontDesk}>
                <span className={styles.liveDot} aria-hidden="true" />
                Front desk · 4 courts · IST
              </span>
            </div>
            <div className={styles.staffIdentity}>
              <span>
                Arjun Yadav
                <small>owner</small>
              </span>
              <Link href="/book" className={styles.headerLink}>
                Book court
              </Link>
              <Link href="/app" className={styles.headerLink}>
                Account
              </Link>
              <LockPortalButton />
            </div>
          </header>
          <StaffNavigation />
          <main id="main-content" className={styles.main}>
            {children}
          </main>
        </div>
      </AdminWorkspaceProvider>
    );
  }

  if (sessionError) {
    return (
      <main id="main-content" className={styles.access}>
        <p className="academy-eyebrow">Staff access</p>
        <h1>Unable to verify access.</h1>
        <p>
          The academy service is unavailable. Staff tools stay locked until your
          account can be verified.
        </p>
        <Link className="academy-button-secondary" href="/admin">
          Try again
        </Link>
        <Link href="/">Back to the academy</Link>
      </main>
    );
  }
  if (!session?.configured) {
    return (
      <main id="main-content" className={styles.access}>
        <p className="academy-eyebrow">Staff access</p>
        <h1>Staff tools need setup.</h1>
        <p>
          The academy backend is not connected. An owner must complete the
          service setup before staff can manage bookings.
        </p>
        <Link href="/">Back to the academy</Link>
      </main>
    );
  }
  if (!session.user) redirect("/sign-in?next=%2Fadmin");
  return (
    <main id="main-content" className={styles.access}>
      <p className="academy-eyebrow">Staff access</p>
      <h1>This account is a player account.</h1>
      <p>
        Staff tools require an owner or staff account. Contact the academy owner
        if you work here.
      </p>
      <Link className="academy-button" href="/app">
        Go to your account
      </Link>
    </main>
  );
}

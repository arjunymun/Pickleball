"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CalendarDays, LayoutGrid } from "lucide-react";
import type {
  AcademyMembership,
  AcademySession,
  MembershipCheckoutPayload,
} from "@/lib/academy/contracts";
import { academyPost, newIdempotencyKey } from "@/lib/academy/client";
import { ACADEMY, formatMoney } from "@/lib/academy/config";
import {
  activateSandboxMembership,
  cancelSandboxMembershipRenewal,
  getSandboxAccount,
  useSandboxVersion,
} from "@/lib/academy/sandbox-store";
import { useIsClient } from "@/lib/academy/use-is-client";
import { formatCourtDate } from "@/lib/academy/time";
import { CheckoutSheet } from "./checkout-sheet";
import { useCustomerData } from "./customer-data";
import { openPaymentCheckout } from "./payment-checkout";
import styles from "./academy-customer.module.css";

export function AcademyMembershipPage() {
  const router = useRouter();
  const isClient = useIsClient();
  const sandboxVersion = useSandboxVersion();
  const session = useCustomerData<AcademySession>("/api/session");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [renewalConsent, setRenewalConsent] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [monthlyVisits, setMonthlyVisits] = useState<8 | 16 | 20 | 24>(20);
  const checkoutKey = useRef<string | null>(null);

  const localAccount =
    isClient && sandboxVersion >= 0 ? getSandboxAccount() : null;
  const useLocalMode =
    isClient &&
    !session.loading &&
    (Boolean(session.error) || session.data?.paymentMode !== "live");

  const effectiveSession: AcademySession | null = useLocalMode
    ? localAccount
      ? {
          user: localAccount.user,
          configured: true,
          paymentMode: "live",
          membership: localAccount.membership,
        }
      : {
          user: null,
          configured: true,
          paymentMode: "live",
          membership: null,
        }
    : session.data;
  const effectiveLoading = useLocalMode ? false : session.loading;
  const effectiveError = useLocalMode ? null : session.error;
  const membership = effectiveSession?.membership;
  const active = membership?.status === "active";

  async function completeLocalMembership() {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      await new Promise((resolve) => setTimeout(resolve, 350));
      activateSandboxMembership();
      setCheckoutOpen(false);
      setNotice(
        "Membership is now active. Your ₹400/hour member court rate applies immediately.",
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function join() {
    if (busy || !renewalConsent) return;
    if (useLocalMode) {
      if (!effectiveSession?.user) {
        router.push("/sign-in?next=%2Fmembership");
        return;
      }
      setCheckoutOpen(true);
      return;
    }
    if (!effectiveSession?.user) {
      router.push("/sign-in?next=%2Fmembership");
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      checkoutKey.current ??= newIdempotencyKey();
      const checkout = await academyPost<MembershipCheckoutPayload>(
        "/api/memberships/checkout",
        { idempotencyKey: checkoutKey.current },
      );
      await openPaymentCheckout({
        key: checkout.keyId,
        subscription_id: checkout.subscriptionId,
        currency: checkout.currency,
        name: ACADEMY.name,
        description: "Monthly academy membership",
        prefill: {
          name: effectiveSession.user.name,
          email: effectiveSession.user.email,
        },
      });
      router.push("/app?membership=pending");
    } catch (cause) {
      setNotice(
        cause instanceof Error
          ? cause.message
          : "Membership checkout could not start.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function cancelRenewal() {
    if (useLocalMode) {
      cancelSandboxMembershipRenewal();
      setNotice(
        "Automatic renewal is cancelled. Your paid benefits continue through the end of the current period.",
      );
      setConfirmCancel(false);
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await academyPost<{ membership: AcademyMembership }>(
        "/api/memberships/cancel",
        {},
      );
      setNotice(
        "Automatic renewal is cancelled. Your paid membership continues until the end of the current period.",
      );
      setConfirmCancel(false);
      session.refresh();
    } catch (cause) {
      setNotice(
        cause instanceof Error
          ? cause.message
          : "We couldn't cancel renewal. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      <p className={styles.breadcrumb}>
        <Link href="/">Home</Link> / Membership
      </p>
      <div className={styles.membershipLayout}>
        <section>
          <h1 className={`academy-heading ${styles.pageHeading}`}>
            Make it your daily game.
          </h1>
          <p className={styles.intro}>
            A little court time, every day. Join the academy and build your
            rhythm.
          </p>
          <p className={`${styles.membershipPrice} ${styles.mobilePrice}`}>
            {formatMoney(ACADEMY.membershipPricePaise)}
            <span> / month · renews monthly</span>
          </p>
          <ul className={styles.benefits}>
            <li>
              <CalendarDays size={23} />
              <span>
                One hour of individual play each day, recorded by staff when you
                visit. Hours do not carry over.
              </span>
            </li>
            <li>
              <LayoutGrid size={23} />
              <span>
                Book a whole court for{" "}
                {formatMoney(ACADEMY.memberCourtPricePaise)} per hour while your
                paid membership is active.
              </span>
            </li>
            <li>
              <Check size={23} />
              <span>
                Cancel automatic renewal anytime. Your membership continues
                through the paid period.
              </span>
            </li>
          </ul>
          <p className={styles.small}>
            Your daily individual-play hour is used in person. It does not
            include a free private court reservation. Individual play is subject
            to court space; call ahead to arrange your visit.
          </p>
          <div className={styles.calcCard} aria-label="Monthly membership value estimator">
            <div className={styles.calcTop}>
              <div>
                <strong>Estimate your monthly value</strong>
                <span>Compare drop-in rates vs. active membership</span>
              </div>
              <div className={styles.calcPills} role="group" aria-label="Monthly sessions">
                {([8, 16, 20, 24] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={monthlyVisits === count}
                    onClick={() => setMonthlyVisits(count)}
                  >
                    {count}/mo
                  </button>
                ))}
              </div>
            </div>
            <div className={styles.calcSummary}>
              <span>
                {monthlyVisits} daily open-play hours (₹125/hr) + 6 member
                court hours (₹100 off) ={" "}
                <strong>
                  {formatMoney(monthlyVisits * 12_500 + 6 * 10_000)} value
                </strong>
              </span>
              <span className={styles.calcSaving}>
                {monthlyVisits * 12_500 + 6 * 10_000 >
                ACADEMY.membershipPricePaise
                  ? `Net upside: ${formatMoney(
                      monthlyVisits * 12_500 +
                        6 * 10_000 -
                        ACADEMY.membershipPricePaise,
                    )}/mo`
                  : "Break-even at 16+ visits/mo"}
              </span>
            </div>
          </div>
          <div className={styles.membershipPhoto}>
            <Image
              src={ACADEMY.photos.daylight}
              quality={90}
              alt="Blue and green outdoor pickleball courts at the academy in daylight"
              fill
              sizes="(max-width:700px) 100vw, 600px"
            />
          </div>
        </section>
        <aside className={styles.review}>
          <h2 className="academy-heading">Academy membership</h2>
          <p className={styles.membershipPrice}>
            {formatMoney(ACADEMY.membershipPricePaise)}
            <span> / month</span>
          </p>
          <p className={styles.intro}>
            Automatically renews every month until you cancel.
          </p>
          {effectiveLoading && !effectiveSession ? (
            <p role="status" className={styles.notice}>
              Checking membership…
            </p>
          ) : effectiveError ? (
            <div className={styles.error} role="alert">
              <p>{effectiveError}</p>
              <button
                type="button"
                className="academy-button-secondary"
                onClick={session.refresh}
              >
                Try again
              </button>
            </div>
          ) : active ? (
            <>
              <span className={styles.badge}>Active member</span>
              {membership.paidThrough && (
                <p className={styles.small}>
                  {membership.cancelAtPeriodEnd
                    ? "Membership ends"
                    : "Paid through"}{" "}
                  {formatCourtDate(membership.paidThrough, { year: "numeric" })}
                  .
                </p>
              )}
              {membership.cancelAtPeriodEnd ? (
                <p className={styles.notice}>
                  Automatic renewal is cancelled. You can continue using your
                  benefits until the paid period ends.
                </p>
              ) : confirmCancel ? (
                <div className={styles.notice}>
                  <p>
                    Stop the next monthly payment? Your current paid benefits
                    will continue.
                  </p>
                  <div className={styles.actionRow}>
                    <button
                      className="academy-button-secondary"
                      onClick={() => void cancelRenewal()}
                      disabled={busy}
                    >
                      {busy ? "Cancelling…" : "Cancel automatic renewal"}
                    </button>
                    <button
                      className="academy-button-secondary"
                      onClick={() => setConfirmCancel(false)}
                      disabled={busy}
                    >
                      Keep renewal
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  className="academy-button-secondary"
                  onClick={() => setConfirmCancel(true)}
                >
                  Manage automatic renewal
                </button>
              )}
              <Link
                href="/book"
                className="academy-button"
                style={{ marginTop: 18 }}
              >
                Book at your member rate
              </Link>
            </>
          ) : membership?.status === "pending" ? (
            <>
              <p className={styles.notice}>
                Membership payment confirmation is pending. Your benefits start
                after the first payment is verified. Check your account before
                subscribing again.
              </p>
              <Link href="/app" className="academy-button">
                Check your account
              </Link>
              <p className={styles.small}>
                If you closed checkout before paying, continue the same
                subscription below. If you already paid, check your account
                first.
              </p>
              <label
                className={styles.small}
                style={{ display: "flex", gap: 10, margin: "18px 0" }}
              >
                <input
                  type="checkbox"
                  checked={renewalConsent}
                  onChange={(event) => setRenewalConsent(event.target.checked)}
                  disabled={busy}
                />
                <span>
                  I agree to {formatMoney(ACADEMY.membershipPricePaise)}{" "}
                  automatic monthly renewal and the{" "}
                  <Link href="/terms">membership terms</Link>.
                </span>
              </label>
              <button
                className={`academy-button-secondary ${styles.fullButton}`}
                onClick={() => void join()}
                disabled={busy || !renewalConsent}
              >
                {busy ? "Opening checkout…" : "Continue membership checkout"}
              </button>
            </>
          ) : (
            <>
              {membership?.status === "past_due" && (
                <p className={styles.notice}>
                  Your renewal payment needs attention. Call the academy to
                  restore your membership; member pricing is unavailable while
                  payment is overdue.
                </p>
              )}
              <label
                className={styles.small}
                style={{ display: "flex", gap: 10, marginBottom: 18 }}
              >
                <input
                  type="checkbox"
                  checked={renewalConsent}
                  onChange={(event) => setRenewalConsent(event.target.checked)}
                  disabled={busy}
                />
                <span>
                  I agree to {formatMoney(ACADEMY.membershipPricePaise)}{" "}
                  automatic monthly renewal and the{" "}
                  <Link href="/terms">membership terms</Link>.
                </span>
              </label>
              <button
                className={`academy-button ${styles.fullButton}`}
                onClick={() => void join()}
                disabled={
                  busy ||
                  !renewalConsent ||
                  membership?.status === "past_due"
                }
              >
                {busy
                  ? "Opening checkout…"
                  : effectiveSession?.user
                    ? "Start monthly membership"
                    : "Sign in to join"}
              </button>
            </>
          )}
          {notice && (
            <p role="status" className={styles.notice}>
              {notice}
            </p>
          )}
          <p className={styles.small}>
            Questions? Call <a href={ACADEMY.phoneHref}>{ACADEMY.phone}</a>.
            Read our <Link href="/terms">terms</Link> and{" "}
            <Link href="/privacy">privacy notice</Link>.
          </p>
        </aside>
      </div>
      <CheckoutSheet
        open={checkoutOpen}
        title="Monthly academy membership"
        subtitle="Renews monthly · ₹400/hr courts + 1 daily individual hour"
        amountPaise={ACADEMY.membershipPricePaise}
        busy={busy}
        onClose={() => setCheckoutOpen(false)}
        onConfirm={completeLocalMembership}
      />
    </div>
  );
}

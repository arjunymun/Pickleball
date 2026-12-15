"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";
import { academyFetch, academyPost } from "@/lib/academy/client";
import { ACADEMY, formatMoney } from "@/lib/academy/config";
import type {
  AcademyAttendance,
  AcademyCustomer,
  AdminCustomersPayload,
} from "@/lib/academy/contracts";
import {
  getSandboxCustomerBookingCounts,
  getSandboxCustomerLifetimeCounts,
  getSandboxCustomers,
  sandboxRecordAttendance,
  sandboxSaveCustomerNote,
} from "@/lib/academy/sandbox-store";
import {
  addDays,
  formatCourtDate,
  formatCourtTime,
  indiaDate,
} from "@/lib/academy/time";
import { useAdminWorkspaceMode } from "./admin-workspace-context";
import { OperationsDialog } from "./operations-dialog";
import { paidMember, requestKey } from "./operations-utils";
import styles from "./operations.module.css";

type CustomerTierFilter = "all" | "members" | "regulars" | "followup";

export function AcademyCustomers() {
  const workspaceMode = useAdminWorkspaceMode();
  const [customers, setCustomers] = useState<AcademyCustomer[]>([]);
  const [bookingCounts, setBookingCounts] = useState<
    Record<string, { count: number; spentPaise: number }>
  >({});
  const [lifetimeCounts, setLifetimeCounts] = useState<
    Record<string, { count: number; spentPaise: number }>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<CustomerTierFilter>("all");
  const [quickBusyId, setQuickBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<AcademyCustomer | null>(null);
  const requestVersion = useRef(0);

  const load = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError("");
    try {
      if (workspaceMode === "local") {
        const result = getSandboxCustomers();
        const counts = getSandboxCustomerBookingCounts(30);
        const lifetime = getSandboxCustomerLifetimeCounts();
        if (version === requestVersion.current) {
          setCustomers(result.customers);
          setBookingCounts(counts);
          setLifetimeCounts(lifetime);
        }
      } else {
        const result = await academyFetch<AdminCustomersPayload>(
          "/api/admin/customers",
        );
        if (version === requestVersion.current) setCustomers(result.customers);
      }
    } catch (failure) {
      if (version === requestVersion.current)
        setError(
          failure instanceof Error ? failure.message : "Unable to load players.",
        );
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [workspaceMode]);

  useEffect(() => {
    void load();
    return () => {
      requestVersion.current += 1;
    };
  }, [load]);

  const today = indiaDate();
  const idleCutoff = addDays(today, -5);
  const query = search.trim().toLowerCase();

  function isFrequentRegular(customer: AcademyCustomer): boolean {
    return !paidMember(customer.membership) && (bookingCounts[customer.id]?.count ?? 0) >= 6;
  }

  function needsFollowUp(customer: AcademyCustomer): boolean {
    if (!paidMember(customer.membership)) return false;
    if (customer.membership?.cancelAtPeriodEnd) return true;
    return !customer.attendance.some(
      (entry) => entry.date >= idleCutoff && entry.date <= today,
    );
  }

  const visible = customers.filter((customer) => {
    const matchesSearch = [
      customer.name,
      customer.email,
      customer.phone ?? "",
    ].some((value) => value.toLowerCase().includes(query));
    if (!matchesSearch) return false;
    if (tierFilter === "members") return paidMember(customer.membership);
    if (tierFilter === "regulars") return isFrequentRegular(customer);
    if (tierFilter === "followup") return needsFollowUp(customer);
    return true;
  });

  const memberCount = customers.filter((c) => paidMember(c.membership)).length;
  const regularCount = customers.filter((c) => isFrequentRegular(c)).length;
  const followupCount = customers.filter((c) => needsFollowUp(c)).length;

  async function saved(message: string) {
    setSelected(null);
    setNotice(message);
    await load();
  }

  async function quickCheckIn(customer: AcademyCustomer) {
    setQuickBusyId(customer.id);
    setError("");
    try {
      if (workspaceMode === "local") {
        sandboxRecordAttendance(customer.id, today);
      } else {
        await academyPost<{ attendance: AcademyAttendance }>(
          "/api/admin/attendance",
          {
            customerId: customer.id,
            date: today,
            idempotencyKey: `${customer.id}:${today}:${Date.now()}`,
          },
        );
      }
      setNotice(
        `${customer.name}'s individual member hour recorded for ${formatCourtDate(today)}.`,
      );
      await load();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to record attendance.",
      );
    } finally {
      setQuickBusyId(null);
    }
  }

  return (
    <>
      <div className={styles.pageHeading}>
        <div>
          <p className="academy-eyebrow">Front desk · players</p>
          <h1>Players &amp; attendance.</h1>
          <p>
            VIP members, frequent court regulars, daily attendance check-ins,
            and staff notes.
          </p>
        </div>
        <button
          type="button"
          className="academy-button-secondary"
          disabled={loading}
          onClick={() => void load()}
        >
          Refresh
        </button>
      </div>

      <section className={styles.membershipInfo}>
        <div>
          <h2>One daily individual hour.</h2>
          <p>
            {formatMoney(ACADEMY.membershipPricePaise)} / month · only active,
            paid members qualify. Each visit is recorded once per IST day.
          </p>
        </div>
        <p>
          A ₹0 member individual reservation records attendance automatically.
          Record group participants here. Members&apos; regular court bookings
          cost {formatMoney(ACADEMY.memberCourtPricePaise)}.
        </p>
      </section>

      {notice && (
        <p className={styles.success} role="status">
          {notice}
        </p>
      )}
      {error && (
        <div className="academy-alert" role="alert">
          {error}
          <p>Player records may be out of date. Refresh before taking action.</p>
        </div>
      )}

      <div className={styles.rosterToolbar}>
        <label>
          Search registered players
          <input
            className="academy-input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email or phone"
          />
        </label>
        <div
          className={styles.filterPills}
          role="group"
          aria-label="Filter players by tier"
        >
          {(
            [
              ["all", `All (${customers.length})`],
              ["members", `Paid members (${memberCount})`],
              ["regulars", `Frequent VIPs (${regularCount})`],
              ["followup", `Needs follow-up (${followupCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`${styles.filterPill} ${key === "members" || key === "regulars" ? styles.filterPillVip : ""}`}
              aria-pressed={tierFilter === key}
              onClick={() => setTierFilter(key)}
            >
              {key === "members" || key === "regulars" ? (
                <Star size={12} fill="currentColor" aria-hidden="true" />
              ) : null}
              {label}
            </button>
          ))}
        </div>
        <span role="status">
          {loading
            ? "Loading players…"
            : `${visible.length} ${visible.length === 1 ? "player" : "players"}`}
        </span>
      </div>

      <div className={styles.roster}>
        {visible.map((customer) => {
          const active = paidMember(customer.membership);
          const frequent = isFrequentRegular(customer);
          const isVip = active || frequent;
          const attended = customer.attendance.find(
            (entry) => entry.date === today,
          );
          const stats = bookingCounts[customer.id];
          const lifeStats = lifetimeCounts[customer.id];
          return (
            <article
              className={`${styles.player} ${isVip ? styles.vipPlayer : ""}`}
              key={customer.id}
            >
              <div>
                <div className={styles.playerNameRow}>
                  <h2>
                    {isVip ? (
                      <Star
                        size={16}
                        fill="currentColor"
                        className={styles.vipStar}
                        aria-hidden="true"
                      />
                    ) : null}
                    {customer.name}
                  </h2>
                  {active ? (
                    <span className={styles.vipTag}>VIP Member</span>
                  ) : frequent ? (
                    <span className={styles.vipTag}>VIP Regular</span>
                  ) : null}
                </div>
                <p>{customer.email}</p>
                {customer.phone && <p>{customer.phone}</p>}
                {stats ? (
                  <p>
                    {stats.count} {stats.count === 1 ? "booking" : "bookings"} ·{" "}
                    {formatMoney(stats.spentPaise)} (30d)
                    {lifeStats ? ` · ${lifeStats.count} since Apr 2026` : ""}
                  </p>
                ) : null}
              </div>

              <div className={styles.playerMembership}>
                <span
                  className={`${styles.badge} ${active || frequent ? styles.memberBadge : ""}`}
                >
                  {active
                    ? "Paid member"
                    : customer.membership
                      ? customer.membership.status.replaceAll("_", " ")
                      : frequent
                        ? "Frequent regular"
                        : "Standard player"}
                </span>
                {customer.membership?.paidThrough && (
                  <p>
                    Paid through {formatCourtDate(customer.membership.paidThrough)}
                    {customer.membership.cancelAtPeriodEnd
                      ? " · Cancelling"
                      : ""}
                  </p>
                )}
                <p>
                  {attended
                    ? `Today's visit: ${formatCourtTime(attended.checkedInAt)}`
                    : "No member visit recorded today"}
                </p>
              </div>

              <div className={styles.playerActions}>
                {active && !attended ? (
                  <button
                    type="button"
                    className={styles.quickVisitBtn}
                    disabled={loading || quickBusyId === customer.id}
                    onClick={() => void quickCheckIn(customer)}
                  >
                    {quickBusyId === customer.id ? "Saving…" : "Record visit"}
                  </button>
                ) : null}
                <button
                  className="academy-button-secondary"
                  type="button"
                  disabled={loading || Boolean(error)}
                  onClick={() => setSelected(customer)}
                >
                  Player details
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {!loading && !error && visible.length === 0 && (
        <div className={styles.empty}>
          <h2>
            {query || tierFilter !== "all"
              ? "No players match your filter."
              : "No registered players yet."}
          </h2>
          <p>
            {query || tierFilter !== "all"
              ? "Try clearing the search box or switching tier tabs."
              : "Players appear here after signing in to the academy."}
          </p>
        </div>
      )}

      {selected && (
        <PlayerDetails
          key={selected.id}
          customer={selected}
          onClose={() => setSelected(null)}
          onSaved={saved}
        />
      )}
    </>
  );
}

function PlayerDetails({
  customer,
  onClose,
  onSaved,
}: {
  customer: AcademyCustomer;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const workspaceMode = useAdminWorkspaceMode();
  const [note, setNote] = useState(customer.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const retry = useRef<{ signature: string; key: string } | null>(null);
  const today = indiaDate();
  const attended = customer.attendance.find((entry) => entry.date === today);
  const active = paidMember(customer.membership);

  async function saveNote() {
    setBusy(true);
    setError("");
    try {
      if (!note.trim()) throw new Error("Write a note before saving.");
      if (workspaceMode === "local") {
        sandboxSaveCustomerNote(customer.id, note.trim());
      } else {
        await academyPost<{ ok: true }>(
          `/api/admin/customers/${customer.id}/notes`,
          { body: note.trim() },
        );
      }
      await onSaved(`Staff note saved for ${customer.name}.`);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Unable to save this note.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function attendance() {
    setBusy(true);
    setError("");
    try {
      const body = { customerId: customer.id, date: today };
      if (workspaceMode === "local") {
        sandboxRecordAttendance(customer.id, today);
      } else {
        await academyPost<{ attendance: AcademyAttendance }>(
          "/api/admin/attendance",
          { ...body, idempotencyKey: requestKey(retry, body) },
        );
      }
      await onSaved(
        `${customer.name}'s individual member hour recorded for ${formatCourtDate(today)}.`,
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to record attendance.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <OperationsDialog
      title="Player details"
      onClose={onClose}
      dismissDisabled={busy}
    >
      <div className={styles.detailHeader}>
        <p className={styles.detailName}>{customer.name}</p>
        {active ? (
          <span className={styles.vipPill}>
            <Star size={12} fill="currentColor" aria-hidden="true" />
            VIP Member
          </span>
        ) : null}
      </div>
      <p className={styles.detailSubtitle}>
        {customer.email}
        {customer.phone ? ` · ${customer.phone}` : ""}
      </p>
      <section className={styles.notePanel}>
        <h3>Membership</h3>
        <p>
          {active
            ? "Active, paid membership"
            : customer.membership
              ? `Membership ${customer.membership.status.replaceAll("_", " ")}`
              : "No membership"}
        </p>
        {customer.membership?.paidThrough && (
          <p>
            Paid through {formatCourtDate(customer.membership.paidThrough)} IST.
            {customer.membership.cancelAtPeriodEnd
              ? " Ends after this paid period."
              : ""}
          </p>
        )}
        <p>
          {formatMoney(ACADEMY.membershipPricePaise)} monthly · one individual
          hour daily. No unused hours carry over; court bookings are{" "}
          {formatMoney(ACADEMY.memberCourtPricePaise)}.
        </p>
        <button
          className="academy-button"
          type="button"
          disabled={busy || !active || Boolean(attended)}
          onClick={() => void attendance()}
        >
          {attended
            ? "Today's member visit recorded"
            : busy
              ? "Saving…"
              : "Record today's member hour"}
        </button>
        {!active && (
          <p className={styles.helper}>
            A verified paid membership is required. Staff cannot activate
            membership without payment.
          </p>
        )}
        <p className={styles.helper}>
          Record a player joining an existing group session when they arrive.
          This consumes today&apos;s included hour and does not reserve another
          court. A ₹0 member reservation already records attendance
          automatically.
        </p>
      </section>
      {customer.attendance.length > 0 && (
        <section className={styles.attendanceHistory}>
          <h3>Recent member visits</h3>
          <ul>
            {customer.attendance
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 7)
              .map((entry) => (
                <li key={entry.id}>
                  <span>{formatCourtDate(entry.date)}</span>
                  <span>{formatCourtTime(entry.checkedInAt)} IST</span>
                </li>
              ))}
          </ul>
        </section>
      )}
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          void saveNote();
        }}
      >
        <label>
          Staff note
          <textarea
            className="academy-input"
            rows={5}
            required
            maxLength={2000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
        <p className={styles.helper}>
          Use practical details for the front desk. Notes are visible only to
          authorized staff.
        </p>
        {error && (
          <p className="academy-alert" role="alert">
            {error}
          </p>
        )}
        <button
          className="academy-button-secondary"
          type="submit"
          disabled={busy}
        >
          {busy ? "Saving…" : "Save note"}
        </button>
      </form>
    </OperationsDialog>
  );
}

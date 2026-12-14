"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  LayoutGrid,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { AnalyticsBoard } from "@/components/admin/analytics-board";
import analyticsStyles from "@/components/admin/analytics.module.css";
import type { AnalyticsWindowDays } from "@/lib/academy/analytics";
import { ACADEMY, formatMoney } from "@/lib/academy/config";
import { buildDemoAnalytics } from "@/lib/academy/demo-analytics-seed";
import styles from "@/components/demo/walkthrough.module.css";

type WalkthroughTab = "booking" | "desk" | "analytics";
type SampleStatus = "available" | "held" | "confirmed" | "checked_in" | "completed";
type DeskEntryMode = "walk_in" | "playo" | "hudle" | "block";

interface SampleDeskCell {
  kind: "booking" | "block";
  label: string;
  source: string;
  checkedIn?: boolean;
}

const DESK_HOURS = [18, 19, 20, 21];
const DESK_COURTS = [1, 2, 3, 4];

function initialDeskState(): Record<string, SampleDeskCell> {
  return {
    "1-18": { kind: "booking", label: "Vikram Thapa", source: "Member · Website" },
    "2-18": { kind: "booking", label: "Ananya Chauhan", source: "Playo #1042" },
    "1-19": { kind: "booking", label: "Rohan Joshi", source: "Website direct", checkedIn: true },
    "3-19": { kind: "booking", label: "Kabir Bisht", source: "Walk-in · Cash" },
    "4-20": { kind: "block", label: "Floodlight check", source: "Maintenance" },
  };
}

export function AcademyWalkthrough() {
  const [tab, setTab] = useState<WalkthroughTab>("booking");

  // Tab 1: Player booking lifecycle
  const [court, setCourt] = useState(1);
  const [member, setMember] = useState(false);
  const [status, setStatus] = useState<SampleStatus>("available");
  const [events, setEvents] = useState<string[]>([]);

  // Tab 2: Interactive front-desk sample schedule
  const [deskMode, setDeskMode] = useState<DeskEntryMode>("walk_in");
  const [deskCells, setDeskCells] = useState<Record<string, SampleDeskCell>>(initialDeskState);
  const [deskLog, setDeskLog] = useState<string[]>([]);

  // Tab 3: Operator Analytics & AI Ops
  const [analyticsWindow, setAnalyticsWindow] = useState<AnalyticsWindowDays>(14);
  const demoAnalytics = useMemo(
    () => buildDemoAnalytics(analyticsWindow),
    [analyticsWindow],
  );

  const price = member ? ACADEMY.memberCourtPricePaise : ACADEMY.courtPricePaise;

  function advance(next: SampleStatus, message: string) {
    setStatus(next);
    setEvents((previous) => [...previous, message]);
  }

  function resetBooking() {
    setStatus("available");
    setEvents([]);
  }

  function handleDeskClick(courtNum: number, hour: number) {
    const key = `${courtNum}-${hour}`;
    const existing = deskCells[key];
    const hourLabel = `${hour - 12} PM`;
    if (!existing) {
      const nextCell: SampleDeskCell =
        deskMode === "block"
          ? { kind: "block", label: "Maintenance block", source: "Staff block" }
          : deskMode === "playo"
            ? { kind: "booking", label: "Playo group", source: "Playo manual ref" }
            : deskMode === "hudle"
              ? { kind: "booking", label: "Hudle doubles", source: "Hudle manual ref" }
              : { kind: "booking", label: "Walk-in player", source: "Walk-in · Cash" };
      setDeskCells((prev) => ({ ...prev, [key]: nextCell }));
      setDeskLog((prev) => [
        `Court ${courtNum} at ${hourLabel}: added ${nextCell.label} (${nextCell.source}).`,
        ...prev.slice(0, 4),
      ]);
      return;
    }
    if (existing.kind === "block") {
      setDeskCells((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
      setDeskLog((prev) => [
        `Court ${courtNum} at ${hourLabel}: removed maintenance block; slot reopened.`,
        ...prev.slice(0, 4),
      ]);
      return;
    }
    if (!existing.checkedIn) {
      setDeskCells((prev) => ({
        ...prev,
        [key]: { ...existing, checkedIn: true },
      }));
      setDeskLog((prev) => [
        `Court ${courtNum} at ${hourLabel}: checked in ${existing.label}.`,
        ...prev.slice(0, 4),
      ]);
      return;
    }
    setDeskCells((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
    setDeskLog((prev) => [
      `Court ${courtNum} at ${hourLabel}: cleared sample slot for ${existing.label}.`,
      ...prev.slice(0, 4),
    ]);
  }

  function resetDesk() {
    setDeskCells(initialDeskState());
    setDeskLog([]);
  }

  return (
    <section className={styles.sandbox} aria-labelledby="sandbox-title">
      <div className={styles.intro}>
        <div>
          <p className="academy-eyebrow">Isolated interactive walkthrough</p>
          <h2 id="sandbox-title" className="academy-heading">
            Explore the full club stack.
          </h2>
        </div>
        <span className={styles.badge}>
          <ShieldCheck size={16} /> Sample data only
        </span>
      </div>
      <p className="academy-muted">
        Every tab runs locally in your browser. It creates no real reservation,
        account, payment, or staff access — refreshing resets all sample state.
      </p>

      <div className={styles.tabBar} role="tablist" aria-label="Walkthrough modes">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "booking"}
          className={styles.tabButton}
          onClick={() => setTab("booking")}
        >
          <CalendarClock size={17} /> 1. Player booking
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "desk"}
          className={styles.tabButton}
          onClick={() => setTab("desk")}
        >
          <LayoutGrid size={17} /> 2. Front-desk board
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "analytics"}
          className={styles.tabButton}
          onClick={() => setTab("analytics")}
        >
          <BarChart3 size={17} /> 3. Analytics &amp; insights
        </button>
      </div>

      {tab === "booking" ? (
        <>
          <div className={styles.grid}>
            <div>
              <div className={styles.courts} aria-label="Sample courts">
                {[1, 2, 3, 4].map((number) => (
                  <button
                    key={number}
                    type="button"
                    className={`${styles.court} ${number === court ? styles.selected : ""}`}
                    aria-pressed={number === court}
                    disabled={status !== "available"}
                    onClick={() => setCourt(number)}
                  >
                    <span className={styles.courtLines} aria-hidden="true" />
                    <strong>Court {number}</strong>
                    <span>
                      {number === court ? status.replaceAll("_", " ") : "Available"}
                    </span>
                  </button>
                ))}
              </div>
              <label className={styles.member}>
                <input
                  type="checkbox"
                  checked={member}
                  disabled={status !== "available"}
                  onChange={(event) => setMember(event.target.checked)}
                />{" "}
                Sample active membership (₹400/hr rate)
              </label>
            </div>
            <div className={styles.detail}>
              <p className="academy-eyebrow">Sample player · 7–8 PM · one hour</p>
              <h3 className="academy-heading">Court {court}</h3>
              <strong className={styles.price}>{formatMoney(price)}</strong>
              <p className={styles.status} aria-live="polite">
                {status.replaceAll("_", " ")}
              </p>
              {status === "available" ? (
                <button
                  type="button"
                  className="academy-button"
                  onClick={() =>
                    advance(
                      "held",
                      "Ten-minute hold created via GiST-guarded allocation; inventory reserved and total locked.",
                    )
                  }
                >
                  Create sample hold <ArrowRight size={18} />
                </button>
              ) : null}
              {status === "held" ? (
                <button
                  type="button"
                  className="academy-button"
                  onClick={() =>
                    advance(
                      "confirmed",
                      "Server verified captured payment signature, amount, and INR currency; booking confirmed once.",
                    )
                  }
                >
                  Simulate verified payment <ArrowRight size={18} />
                </button>
              ) : null}
              {status === "confirmed" ? (
                <button
                  type="button"
                  className="academy-button"
                  onClick={() =>
                    advance(
                      "checked_in",
                      "Staff checked in the sample player on the front-desk court board.",
                    )
                  }
                >
                  Sample staff check-in <Check size={18} />
                </button>
              ) : null}
              {status === "checked_in" ? (
                <button
                  type="button"
                  className="academy-button"
                  onClick={() =>
                    advance(
                      "completed",
                      "Session completed; reservation and payment history retained for analytics.",
                    )
                  }
                >
                  Complete sample session <Check size={18} />
                </button>
              ) : null}
              {status === "completed" ? (
                <p className={styles.done}>
                  <Check size={20} /> Sample journey complete.
                </p>
              ) : null}
              <button type="button" className={styles.reset} onClick={resetBooking}>
                <RotateCcw size={16} /> Reset example
              </button>
            </div>
          </div>
          {events.length > 0 ? (
            <ol className={styles.events} aria-label="Sample event history">
              {events.map((event, index) => (
                <li key={index}>
                  <Check size={16} />
                  {event}
                </li>
              ))}
            </ol>
          ) : null}
        </>
      ) : null}

      {tab === "desk" ? (
        <div className={styles.deskWrap}>
          <div className={styles.deskControls}>
            <div className={styles.deskModeGroup} role="group" aria-label="Click action for open slots">
              {(
                [
                  ["walk_in", "Add Walk-in"],
                  ["playo", "Add Playo"],
                  ["hudle", "Add Hudle"],
                  ["block", "Block maintenance"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  className={styles.deskModeButton}
                  aria-pressed={deskMode === mode}
                  onClick={() => setDeskMode(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="button" className={styles.reset} onClick={resetDesk}>
              <RotateCcw size={16} /> Reset board
            </button>
          </div>
          <p className="academy-muted">
            Click any open slot to add a manual reservation or maintenance block;
            click an existing reservation to check the player in.
          </p>
          <div className={styles.deskGrid} role="region" aria-label="Sample evening court schedule">
            <div className={styles.deskHead}>IST</div>
            {DESK_COURTS.map((c) => (
              <div key={c} className={styles.deskHead}>
                Court {c}
              </div>
            ))}
            {DESK_HOURS.map((hour) => (
              <div key={hour} style={{ display: "contents" }}>
                <div className={styles.deskHour}>{hour - 12}:00 PM</div>
                {DESK_COURTS.map((c) => {
                  const cell = deskCells[`${c}-${hour}`];
                  return (
                    <div key={`${c}-${hour}`} className={styles.deskCell}>
                      {cell ? (
                        <button
                          type="button"
                          className={`${styles.deskSlot} ${
                            cell.kind === "block"
                              ? styles.deskBlocked
                              : cell.checkedIn
                                ? styles.deskCheckedIn
                                : styles.deskBooked
                          }`}
                          onClick={() => handleDeskClick(c, hour)}
                        >
                          <strong>{cell.label}</strong>
                          <span>
                            {cell.kind === "block"
                              ? "Blocked · click to clear"
                              : cell.checkedIn
                                ? "Checked in · click to clear"
                                : `${cell.source} · click to check in`}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`${styles.deskSlot} ${styles.deskOpen}`}
                          onClick={() => handleDeskClick(c, hour)}
                        >
                          + Open
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {deskLog.length > 0 ? (
            <ol className={styles.events} aria-label="Front-desk action log">
              {deskLog.map((entry, idx) => (
                <li key={idx}>
                  <Check size={16} />
                  {entry}
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      ) : null}

      {tab === "analytics" ? (
        <div>
          <div className={styles.analyticsControls}>
            <p className="academy-muted" style={{ margin: 0 }}>
              Powered by the exact same pure analytics & AI-ops engine (
              <code>lib/academy/analytics.ts</code>) that runs on{" "}
              <code>/admin/analytics</code>.
            </p>
            <div
              className={analyticsStyles.windowGroup}
              role="group"
              aria-label="Sample analytics window"
            >
              {([7, 14, 30] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  className={analyticsStyles.windowButton}
                  aria-pressed={analyticsWindow === option}
                  onClick={() => setAnalyticsWindow(option)}
                >
                  {option}d
                </button>
              ))}
            </div>
          </div>
          <AnalyticsBoard
            key={analyticsWindow}
            payload={demoAnalytics}
            demoMode
          />
        </div>
      ) : null}
    </section>
  );
}

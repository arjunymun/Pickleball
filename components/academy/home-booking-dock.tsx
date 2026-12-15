"use client";

import { useState } from "react";
import { ArrowUpRight, CalendarDays, Clock3, Sparkles } from "lucide-react";
import { ACADEMY } from "@/lib/academy/config";
import { useIsClient } from "@/lib/academy/use-is-client";
import {
  formatCourtDate,
  formatCourtTime,
  hourInIndia,
  indiaDate,
  slotStart,
} from "@/lib/academy/time";
import styles from "@/components/academy/home.module.css";

const BOOKABLE_HOURS = Array.from(
  { length: ACADEMY.closingHour - ACADEMY.openingHour },
  (_, index) => ACADEMY.openingHour + index,
);

export function HomeBookingDock({ dates }: { dates: string[] }) {
  const isClient = useIsClient();
  const today = dates[0] ?? "2026-04-01";
  const tomorrow = dates[1] ?? today;

  const currentHourIst = isClient ? hourInIndia(new Date().toISOString()) : 17;
  const tonightHour =
    isClient && indiaDate() === today
      ? Math.min(22, Math.max(18, currentHourIst + 1))
      : 19;

  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedHour, setSelectedHour] = useState("19");

  function applyQuickPick(nextDate: string, nextHour: number) {
    setSelectedDate(nextDate);
    setSelectedHour(String(nextHour));
  }

  return (
    <div className={`academy-container ${styles.dockWrap}`}>
      <form
        action="/book"
        className={styles.dock}
        aria-label="Quick court booking search"
      >
        <div className={styles.dockTopRow}>
          <div className={styles.dockTitle}>
            <span className={styles.dockIcon} aria-hidden="true">
              <Sparkles size={16} />
            </span>
            <div>
              <strong>Find an open court in seconds</strong>
              <span>Live 4-court inventory · Instant 10-minute hold · IST</span>
            </div>
          </div>

          <div className={styles.quickPicks} role="group" aria-label="Quick time presets">
            <button
              type="button"
              className={styles.quickChip}
              aria-pressed={
                selectedDate === today && selectedHour === String(tonightHour)
              }
              onClick={() => applyQuickPick(today, tonightHour)}
            >
              Tonight · {formatCourtTime(slotStart(today, tonightHour))}
            </button>
            <button
              type="button"
              className={styles.quickChip}
              aria-pressed={selectedDate === tomorrow && selectedHour === "7"}
              onClick={() => applyQuickPick(tomorrow, 7)}
            >
              Tomorrow · 7:00 am
            </button>
            <button
              type="button"
              className={styles.quickChip}
              aria-pressed={selectedDate === tomorrow && selectedHour === "19"}
              onClick={() => applyQuickPick(tomorrow, 19)}
            >
              Tomorrow · 7:00 pm
            </button>
          </div>
        </div>

        <div className={styles.dockFields}>
          <label className={styles.dockField}>
            <span>
              <CalendarDays size={14} aria-hidden="true" />
              Play date
            </span>
            <select
              className="academy-input"
              name="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              required
            >
              {dates.map((date, idx) => (
                <option key={date} value={date}>
                  {idx === 0
                    ? `Today · ${formatCourtDate(date)}`
                    : idx === 1
                      ? `Tomorrow · ${formatCourtDate(date)}`
                      : formatCourtDate(date)}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.dockField}>
            <span>
              <Clock3 size={14} aria-hidden="true" />
              Start time
            </span>
            <select
              className="academy-input"
              name="time"
              value={selectedHour}
              onChange={(event) => setSelectedHour(event.target.value)}
              required
            >
              {BOOKABLE_HOURS.map((hour) => (
                <option key={hour} value={String(hour)}>
                  {formatCourtTime(slotStart(selectedDate, hour))} IST
                </option>
              ))}
            </select>
          </label>

          <div className={styles.dockRateSummary} aria-hidden="true">
            <span>Court fee</span>
            <strong>₹500 / hr</strong>
            <small>₹400 active members</small>
          </div>

          <button type="submit" className={styles.dockSubmit}>
            Check availability
            <ArrowUpRight size={18} aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}

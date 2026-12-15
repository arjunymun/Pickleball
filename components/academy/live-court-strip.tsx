"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock3, ShieldCheck } from "lucide-react";
import { ACADEMY } from "@/lib/academy/config";
import {
  getSandboxAvailability,
  useSandboxVersion,
} from "@/lib/academy/sandbox-store";
import { useIsClient } from "@/lib/academy/use-is-client";
import {
  addDays,
  formatCourtDate,
  formatCourtTime,
  hourInIndia,
  indiaDate,
  slotStart,
} from "@/lib/academy/time";
import styles from "@/components/academy/home.module.css";

interface UpcomingSlotSummary {
  key: string;
  date: string;
  dayLabel: string;
  hour: number;
  timeLabel: string;
  openCount: number;
  courtStates: boolean[];
}

function gatherUpcomingHours(maxItems: number): UpcomingSlotSummary[] {
  const now = new Date();
  const today = indiaDate(now);
  const tomorrow = addDays(today, 1);
  const nowHour = hourInIndia(now.toISOString());

  const todayAvail = getSandboxAvailability(today);
  const tomorrowAvail = getSandboxAvailability(tomorrow);

  const items: UpcomingSlotSummary[] = [];

  const collectFromDay = (
    date: string,
    dayLabel: string,
    slots: typeof todayAvail.slots,
    minHour: number,
  ) => {
    for (let hour = minHour; hour < ACADEMY.closingHour; hour += 1) {
      if (items.length >= maxItems) break;
      const hourSlots = slots
        .filter((slot) => hourInIndia(slot.startsAt) === hour)
        .sort((a, b) => a.courtId.localeCompare(b.courtId));
      const courtStates = hourSlots.map((slot) => slot.available);
      const openCount = courtStates.filter(Boolean).length;
      items.push({
        key: `${date}-${hour}`,
        date,
        dayLabel,
        hour,
        timeLabel: formatCourtTime(slotStart(date, hour)),
        openCount,
        courtStates:
          courtStates.length === 4 ? courtStates : [true, true, false, false],
      });
    }
  };

  collectFromDay(
    today,
    "Today",
    todayAvail.slots,
    Math.max(ACADEMY.openingHour, nowHour + 1),
  );
  if (items.length < maxItems) {
    collectFromDay(
      tomorrow,
      "Tomorrow",
      tomorrowAvail.slots,
      ACADEMY.openingHour,
    );
  }

  return items;
}

export function HeroLiveStatusCard() {
  const isClient = useIsClient();
  const sandboxVersion = useSandboxVersion();

  const items =
    isClient && sandboxVersion >= 0 ? gatherUpcomingHours(4) : null;
  const firstOpen = items?.find((item) => item.openCount > 0) ?? items?.[0];

  return (
    <aside className={styles.heroCard} aria-label="Live court schedule snapshot">
      <div className={styles.heroCardTop}>
        <div>
          <span className={styles.heroCardEyebrow}>
            <span className={styles.livePulse} aria-hidden="true" />
            Court Board · Live IST
          </span>
          <h2>Next open court hours</h2>
        </div>
        <div className={styles.heroBallBadge} aria-hidden="true">
          <Image
            src="/media/doon-ball.webp"
            alt=""
            width={52}
            height={52}
          />
        </div>
      </div>

      <div className={styles.heroSlotList}>
        {items
          ? items.map((item) => (
              <Link
                key={item.key}
                href={`/book?date=${encodeURIComponent(item.date)}&time=${item.hour}`}
                className={styles.heroSlotRow}
              >
                <div className={styles.heroSlotTime}>
                  <strong>{item.timeLabel}</strong>
                  <span>{item.dayLabel}</span>
                </div>
                <div className={styles.courtMiniBars} aria-hidden="true">
                  {item.courtStates.map((available, idx) => (
                    <span
                      key={idx}
                      className={
                        available ? styles.courtMiniOpen : styles.courtMiniBusy
                      }
                    />
                  ))}
                </div>
                <span
                  className={
                    item.openCount > 0
                      ? styles.slotCountOpen
                      : styles.slotCountFull
                  }
                >
                  {item.openCount > 0 ? `${item.openCount}/4 open` : "Full"}
                </span>
              </Link>
            ))
          : Array.from({ length: 4 }, (_, idx) => (
              <div key={idx} className={styles.heroSlotSkeleton} aria-hidden="true" />
            ))}
      </div>

      <div className={styles.heroCardBottom}>
        <span>
          <ShieldCheck size={15} aria-hidden="true" />
          10-minute hold · ₹500/hr (₹400 member)
        </span>
        <Link
          href={
            firstOpen
              ? `/book?date=${encodeURIComponent(firstOpen.date)}&time=${firstOpen.hour}`
              : "/book"
          }
          className={styles.heroCardLink}
        >
          Lock a slot <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}

export function LiveCourtStrip() {
  const isClient = useIsClient();
  const sandboxVersion = useSandboxVersion();

  const items =
    isClient && sandboxVersion >= 0 ? gatherUpcomingHours(6) : null;

  return (
    <section
      className={`academy-container ${styles.liveStripSection}`}
      aria-labelledby="live-strip-heading"
    >
      <div className={styles.liveStripHeader}>
        <div>
          <span className={styles.sectionTag}>Real-time availability · IST</span>
          <h2 id="live-strip-heading">Upcoming court hours across Courts 01–04</h2>
        </div>
        <Link href="/book" className={styles.stripAllLink}>
          View full 14-day schedule <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <div className={styles.liveStripGrid}>
        {items
          ? items.map((item) => {
              const available = item.openCount > 0;
              return (
                <Link
                  key={item.key}
                  href={`/book?date=${encodeURIComponent(item.date)}&time=${item.hour}`}
                  className={`${styles.liveStripCard} ${!available ? styles.liveStripCardFull : ""}`}
                >
                  <div className={styles.liveStripCardTop}>
                    <span>
                      <Clock3 size={13} aria-hidden="true" />
                      {item.dayLabel} · {formatCourtDate(item.date, { weekday: undefined })}
                    </span>
                    <span
                      className={
                        available ? styles.stripBadgeOpen : styles.stripBadgeFull
                      }
                    >
                      {available ? `${item.openCount} open` : "Booked"}
                    </span>
                  </div>
                  <strong className={styles.liveStripTime}>{item.timeLabel}</strong>
                  <div className={styles.stripCourtDots} aria-hidden="true">
                    {item.courtStates.map((isOpen, idx) => (
                      <span
                        key={idx}
                        className={isOpen ? styles.stripDotOpen : styles.stripDotBusy}
                      >
                        C{idx + 1}
                      </span>
                    ))}
                  </div>
                  <span className={styles.liveStripCta}>
                    {available ? (
                      <>
                        <CheckCircle2 size={14} aria-hidden="true" /> Reserve hour
                      </>
                    ) : (
                      "Check adjacent hours"
                    )}
                  </span>
                </Link>
              );
            })
          : Array.from({ length: 6 }, (_, idx) => (
              <div
                key={idx}
                className={styles.liveStripSkeleton}
                aria-hidden="true"
              />
            ))}
      </div>
    </section>
  );
}

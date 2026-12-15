"use client";

import { Star } from "lucide-react";
import type {
  AcademyBlock,
  AcademyBooking,
  AcademyCourt,
  AdminSchedulePayload,
} from "@/lib/academy/contracts";
import { ACADEMY, formatMoney } from "@/lib/academy/config";
import { hourInIndia, indiaDate, slotStart } from "@/lib/academy/time";
import { displayStatus, sourceLabels } from "./operations-utils";
import styles from "./operations.module.css";

const hours = Array.from(
  { length: ACADEMY.closingHour - ACADEMY.openingHour },
  (_, index) => ACADEMY.openingHour + index,
);

export type BoardFilterMode = "all" | "vip" | "online" | "aggregators" | "desk";
export type VipTier = "vip_member" | "vip_regular";

interface CourtTimelineProps {
  payload: AdminSchedulePayload;
  date: string;
  courts: AcademyCourt[];
  locked: boolean;
  onBooking: (booking: AcademyBooking) => void;
  onBlock: (block: AcademyBlock) => void;
  onOpen: (courtId: string, hour: number) => void;
  now: number;
  vipTiers?: Record<string, VipTier>;
  searchQuery?: string;
  filterMode?: BoardFilterMode;
}

const AGGREGATOR_SET = new Set(["playo", "hudle", "district"]);
const DESK_SET = new Set(["walk_in", "phone", "individual_play"]);

function resolveTier(
  booking: AcademyBooking,
  vipTiers?: Record<string, VipTier>,
): VipTier | undefined {
  if (!vipTiers) return undefined;
  if (booking.customerId && vipTiers[booking.customerId]) {
    return vipTiers[booking.customerId];
  }
  return vipTiers[booking.customerName.trim().toLowerCase()];
}

function matchesFilter(
  booking: AcademyBooking,
  tier: VipTier | undefined,
  searchQuery: string,
  filterMode: BoardFilterMode,
): boolean {
  if (filterMode === "vip" && !tier) return false;
  if (filterMode === "online" && booking.source !== "online") return false;
  if (filterMode === "aggregators" && !AGGREGATOR_SET.has(booking.source))
    return false;
  if (filterMode === "desk" && !DESK_SET.has(booking.source)) return false;
  const q = searchQuery.trim().toLowerCase();
  if (!q) return true;
  return [booking.customerName, booking.reference ?? "", sourceLabels[booking.source]].some(
    (field) => field.toLowerCase().includes(q),
  );
}

export function CourtTimeline({
  payload,
  date,
  courts,
  locked,
  onBooking,
  onBlock,
  onOpen,
  now,
  vipTiers,
  searchQuery = "",
  filterMode = "all",
}: CourtTimelineProps) {
  const isToday = date === indiaDate(new Date(now));
  const currentHour = isToday ? hourInIndia(new Date(now).toISOString()) : -1;

  return (
    <div
      className={styles.timelineScroll}
      tabIndex={0}
      aria-label="Hourly schedule; scroll horizontally to see every court"
    >
      <div
        className={styles.timeline}
        role="table"
        aria-label={`Reservations for ${date}`}
        aria-busy={locked}
        style={{
          gridTemplateColumns: `72px repeat(${courts.length}, minmax(168px, 1fr))`,
          minWidth: courts.length > 1 ? 744 : 240,
        }}
      >
        <div className={styles.timelineRow} role="row">
          <div className={styles.timelineCorner} role="columnheader">
            IST
          </div>
          {courts.map((court) => (
            <div className={styles.courtHeading} role="columnheader" key={court.id}>
              <span>0{court.number}</span>
              {court.name}
            </div>
          ))}
        </div>
        {hours.map((hour) => {
          const isCurrentHour = isToday && hour === currentHour;
          return (
            <div className={styles.timelineRow} role="row" key={hour}>
              <div
                className={`${styles.hour} ${isCurrentHour ? styles.hourNow : ""}`}
                role="rowheader"
              >
                {String(hour).padStart(2, "0")}:00
                {isCurrentHour ? (
                  <span className={styles.nowTag}>Now</span>
                ) : null}
              </div>
              {courts.map((court) => {
                const start = new Date(slotStart(date, hour)).getTime();
                const end = start + 3_600_000;
                const bookings = payload.bookings.filter(
                  (booking) =>
                    booking.courtId === court.id &&
                    new Date(booking.startsAt).getTime() < end &&
                    new Date(booking.endsAt).getTime() > start,
                );
                const blocks = payload.blocks.filter(
                  (block) =>
                    block.courtId === court.id &&
                    new Date(block.startsAt).getTime() < end &&
                    new Date(block.endsAt).getTime() > start,
                );
                const active = bookings.some((booking) =>
                  [
                    "held",
                    "confirmed",
                    "checked_in",
                    "completed",
                    "no_show",
                  ].includes(booking.status),
                );
                const past = end <= now;
                return (
                  <div
                    className={`${styles.cell} ${isCurrentHour ? styles.cellNow : ""}`}
                    key={`${court.id}-${hour}`}
                    role="cell"
                  >
                    {bookings.map((booking) => {
                      const tier = resolveTier(booking, vipTiers);
                      const isFinished = [
                        "cancelled",
                        "expired",
                        "no_show",
                        "completed",
                      ].includes(booking.status);
                      const statusClass =
                        booking.status === "held"
                          ? styles.held
                          : isFinished
                            ? tier
                              ? styles.vipFinished
                              : styles.finished
                            : booking.status === "checked_in"
                              ? tier
                                ? styles.vipCheckedIn
                                : styles.checkedIn
                              : tier
                                ? styles.vipReservation
                                : styles.confirmed;
                      const matched = matchesFilter(
                        booking,
                        tier,
                        searchQuery,
                        filterMode,
                      );
                      return (
                        <button
                          type="button"
                          key={booking.id}
                          disabled={locked}
                          className={`${styles.reservation} ${statusClass} ${!matched ? styles.dimmed : ""}`}
                          onClick={() => onBooking(booking)}
                        >
                          <strong>
                            {tier ? (
                              <Star
                                size={13}
                                fill="currentColor"
                                className={styles.vipStar}
                                aria-hidden="true"
                              />
                            ) : null}
                            {booking.customerName}
                          </strong>
                          {tier ? (
                            <em className={styles.vipTag}>
                              {tier === "vip_member" ? "VIP Member" : "VIP Regular"}
                            </em>
                          ) : null}
                          <span>
                            {displayStatus(booking.status)} ·{" "}
                            {sourceLabels[booking.source]}
                          </span>
                          <small>
                            {formatMoney(booking.amountPaise)} ·{" "}
                            {displayStatus(booking.paymentStatus)}
                          </small>
                        </button>
                      );
                    })}
                    {blocks.map((block) => (
                      <button
                        type="button"
                        key={block.id}
                        disabled={locked}
                        className={`${styles.reservation} ${styles.blocked} ${searchQuery.trim() || filterMode !== "all" ? styles.dimmed : ""}`}
                        onClick={() => onBlock(block)}
                      >
                        <strong>Maintenance</strong>
                        <span>{block.reason}</span>
                      </button>
                    ))}
                    {!active && blocks.length === 0 && (
                      <button
                        type="button"
                        className={styles.openSlot}
                        disabled={past || locked}
                        onClick={() => onOpen(court.id, hour)}
                        aria-label={`Add reservation on ${court.name} at ${hour}:00 on ${date}`}
                      >
                        {past ? "Elapsed" : "+ Add"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

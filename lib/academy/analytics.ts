import { ACADEMY, formatMoney } from "@/lib/academy/config";
import type {
  AcademyBooking,
  AcademyCustomer,
  AdminSchedulePayload,
  BookingSource,
} from "@/lib/academy/contracts";
import { addDays, formatCourtDate, formatCourtTime, hourInIndia, slotStart } from "@/lib/academy/time";

export type AnalyticsWindowDays = 7 | 14 | 30;
export type AnalyticsWindowOption = AnalyticsWindowDays | 90 | "all";

export interface DailyTrendPoint {
  date: string;
  label: string;
  bookingCount: number;
  occupiedHours: number;
  capacityHours: number;
  utilizationPct: number;
  collectedPaise: number;
  refundedPaise: number;
  netRevenuePaise: number;
  noShowCount: number;
  cancelledCount: number;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  daysCount: number;
  bookingCount: number;
  occupiedHours: number;
  capacityHours: number;
  utilizationPct: number;
  collectedPaise: number;
  refundedPaise: number;
  netRevenuePaise: number;
}

export interface HourlyUtilizationBucket {
  hour: number;
  label: string;
  occupiedCourtHours: number;
  capacityCourtHours: number;
  utilizationPct: number;
  band: "peak" | "steady" | "off_peak";
}

export interface SourceBreakdownItem {
  source: BookingSource;
  label: string;
  bookingCount: number;
  revenuePaise: number;
  sharePct: number;
}

export interface CourtPerformanceItem {
  courtId: string;
  courtName: string;
  occupiedHours: number;
  capacityHours: number;
  utilizationPct: number;
  revenuePaise: number;
}

export type PlayerVipTier = "vip_member" | "vip_regular" | "player";

export interface TopPlayerItem {
  key: string;
  name: string;
  bookingCount: number;
  revenuePaise: number;
  tier: PlayerVipTier;
}

export interface MembershipHealthSummary {
  totalCustomers: number;
  activePaidMembers: number;
  cancellingAtPeriodEnd: number;
  pastDueOrPending: number;
  estimatedMonthlyRecurringPaise: number;
  activeTodayCount: number;
  idleMembersCount: number;
}

export type AutomationCategory =
  | "off_peak_fill"
  | "member_retention"
  | "renewal_risk"
  | "membership_upgrade"
  | "no_show_recovery";

export interface AutomationDraft {
  id: string;
  category: AutomationCategory;
  priority: "high" | "medium" | "low";
  title: string;
  summary: string;
  impactLabel: string;
  recipientName?: string;
  recipientPhone?: string | null;
  recipientEmail?: string;
  channel: "whatsapp" | "broadcast";
  draftMessage: string;
  whatsappHref: string | null;
}

export interface AdminAnalyticsPayload {
  windowDays: number;
  windowLabel: string;
  startDate: string;
  endDate: string;
  generatedAt: string;
  summary: {
    totalBookings: number;
    activeBookings: number;
    occupiedHours: number;
    capacityHours: number;
    utilizationPct: number;
    collectedPaise: number;
    refundedPaise: number;
    netRevenuePaise: number;
    noShowRatePct: number;
    cancellationRatePct: number;
    avgRevenuePerOccupiedHourPaise: number;
    directSharePct: number;
    aggregatorSharePct: number;
    offPeakOpenCourtHours: number;
  };
  dailyTrends: DailyTrendPoint[];
  monthlyTrends: MonthlyTrendPoint[];
  hourlyHeatmap: HourlyUtilizationBucket[];
  sourceMix: SourceBreakdownItem[];
  courtPerformance: CourtPerformanceItem[];
  topPlayers: TopPlayerItem[];
  membershipHealth: MembershipHealthSummary;
  automationDrafts: AutomationDraft[];
}

export interface CopilotAnswer {
  headline: string;
  details: string[];
  suggestedAction: string;
}

const SOURCE_LABELS: Record<BookingSource, string> = {
  online: "Website direct",
  walk_in: "Walk-in",
  phone: "Phone desk",
  playo: "Playo",
  hudle: "Hudle",
  district: "District",
  individual_play: "Individual play",
};

const AGGREGATOR_SOURCES = new Set<BookingSource>(["playo", "hudle", "district"]);
const OCCUPIED_STATUSES = new Set<AcademyBooking["status"]>([
  "confirmed",
  "checked_in",
  "completed",
  "no_show",
]);

function roundPct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 100);
}

function durationHours(startsAt: string, endsAt: string): number {
  const diffMs = new Date(endsAt).getTime() - new Date(startsAt).getTime();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return 1;
  return Math.max(1, Math.round(diffMs / 3_600_000));
}

function isActivePaidMember(customer: AcademyCustomer, referenceDate: string): boolean {
  const membership = customer.membership;
  if (!membership || membership.status !== "active") return false;
  if (!membership.paidThrough) return true;
  return membership.paidThrough.slice(0, 10) >= referenceDate;
}

export function buildWhatsAppHref(
  phone: string | null | undefined,
  text: string,
): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export function computeAcademyAnalytics(input: {
  schedules: AdminSchedulePayload[];
  customers: AcademyCustomer[];
  windowDays: number;
  windowLabel?: string;
  endDate: string;
  generatedAt?: string;
}): AdminAnalyticsPayload {
  const { schedules, customers, windowDays, endDate } = input;
  const windowLabel = input.windowLabel ?? `${windowDays}d`;
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const sortedSchedules = schedules
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));
  const startDate =
    sortedSchedules[0]?.date ?? addDays(endDate, -(windowDays - 1));
  const hoursPerDay = ACADEMY.closingHour - ACADEMY.openingHour;

  // Map courts from first schedule that has them
  const courtMap = new Map<
    string,
    { courtId: string; courtName: string; occupiedHours: number; capacityHours: number; revenuePaise: number }
  >();
  for (const schedule of sortedSchedules) {
    for (const court of schedule.courts) {
      if (!courtMap.has(court.id)) {
        courtMap.set(court.id, {
          courtId: court.id,
          courtName: court.name,
          occupiedHours: 0,
          capacityHours: 0,
          revenuePaise: 0,
        });
      }
    }
  }

  const hourlyOccupied = new Map<number, number>();
  const hourlyCapacity = new Map<number, number>();
  for (let h = ACADEMY.openingHour; h < ACADEMY.closingHour; h += 1) {
    hourlyOccupied.set(h, 0);
    hourlyCapacity.set(h, 0);
  }

  const sourceStats = new Map<
    BookingSource,
    { bookingCount: number; revenuePaise: number }
  >();
  const nonMemberBookingsByName = new Map<
    string,
    { name: string; count: number; totalPaise: number; customer?: AcademyCustomer }
  >();
  const playerAggregates = new Map<
    string,
    {
      key: string;
      name: string;
      bookingCount: number;
      revenuePaise: number;
      isMember: boolean;
    }
  >();
  const customerById = new Map(customers.map((c) => [c.id, c]));

  let totalBookings = 0;
  let activeBookings = 0;
  let totalOccupiedHours = 0;
  let totalCapacityHours = 0;
  let totalCollectedPaise = 0;
  let totalRefundedPaise = 0;
  let totalNoShows = 0;
  let totalCancelled = 0;
  let directCount = 0;
  let aggregatorCount = 0;
  const noShowBookings: AcademyBooking[] = [];

  const dailyTrends: DailyTrendPoint[] = sortedSchedules.map((schedule) => {
    const courtCount = schedule.courts.length || ACADEMY.courtCount;
    const blockedByCourtHour = new Set<string>();
    for (const block of schedule.blocks) {
      const startHour = hourInIndia(block.startsAt);
      const hrs = durationHours(block.startsAt, block.endsAt);
      for (let offset = 0; offset < hrs; offset += 1) {
        const h = startHour + offset;
        if (h >= ACADEMY.openingHour && h < ACADEMY.closingHour) {
          blockedByCourtHour.add(`${block.courtId}:${h}`);
        }
      }
    }

    let dayCapacity = 0;
    for (const court of schedule.courts) {
      const perf = courtMap.get(court.id);
      for (let h = ACADEMY.openingHour; h < ACADEMY.closingHour; h += 1) {
        if (!blockedByCourtHour.has(`${court.id}:${h}`)) {
          dayCapacity += 1;
          hourlyCapacity.set(h, (hourlyCapacity.get(h) ?? 0) + 1);
          if (perf) perf.capacityHours += 1;
        }
      }
    }
    if (schedule.courts.length === 0) {
      dayCapacity = courtCount * hoursPerDay;
      for (let h = ACADEMY.openingHour; h < ACADEMY.closingHour; h += 1) {
        hourlyCapacity.set(h, (hourlyCapacity.get(h) ?? 0) + courtCount);
      }
    }

    let dayOccupied = 0;
    let dayNoShows = 0;
    let dayCancelled = 0;

    for (const booking of schedule.bookings) {
      totalBookings += 1;
      if (booking.status === "cancelled") {
        dayCancelled += 1;
        totalCancelled += 1;
      }
      if (booking.status === "no_show") {
        dayNoShows += 1;
        totalNoShows += 1;
        noShowBookings.push(booking);
      }

      if (OCCUPIED_STATUSES.has(booking.status)) {
        activeBookings += 1;
        const hrs = durationHours(booking.startsAt, booking.endsAt);
        dayOccupied += hrs;
        const startHour = hourInIndia(booking.startsAt);
        for (let offset = 0; offset < hrs; offset += 1) {
          const h = startHour + offset;
          if (h >= ACADEMY.openingHour && h < ACADEMY.closingHour) {
            hourlyOccupied.set(h, (hourlyOccupied.get(h) ?? 0) + 1);
          }
        }

        const netBookingPaise = Math.max(
          0,
          booking.amountPaise - booking.refundedPaise,
        );
        const perf = courtMap.get(booking.courtId);
        if (perf) {
          perf.occupiedHours += hrs;
          perf.revenuePaise += netBookingPaise;
        }

        const src = sourceStats.get(booking.source) ?? {
          bookingCount: 0,
          revenuePaise: 0,
        };
        src.bookingCount += 1;
        src.revenuePaise += netBookingPaise;
        sourceStats.set(booking.source, src);

        if (AGGREGATOR_SOURCES.has(booking.source)) aggregatorCount += 1;
        else directCount += 1;

        const linkedCustomer = booking.customerId
          ? customerById.get(booking.customerId)
          : undefined;
        const memberActive = linkedCustomer
          ? isActivePaidMember(linkedCustomer, endDate)
          : false;
        const playerKey =
          booking.customerId ?? booking.customerName.trim().toLowerCase();
        const existingPlayer = playerAggregates.get(playerKey) ?? {
          key: playerKey,
          name: linkedCustomer?.name ?? booking.customerName,
          bookingCount: 0,
          revenuePaise: 0,
          isMember: memberActive,
        };
        existingPlayer.bookingCount += 1;
        existingPlayer.revenuePaise += netBookingPaise;
        existingPlayer.isMember = existingPlayer.isMember || memberActive;
        playerAggregates.set(playerKey, existingPlayer);

        if (!memberActive && booking.source !== "individual_play") {
          const key = booking.customerId ?? booking.customerName.trim().toLowerCase();
          const current = nonMemberBookingsByName.get(key) ?? {
            name: linkedCustomer?.name ?? booking.customerName,
            count: 0,
            totalPaise: 0,
            customer: linkedCustomer,
          };
          current.count += 1;
          current.totalPaise += netBookingPaise;
          nonMemberBookingsByName.set(key, current);
        }
      }
    }

    const collected = schedule.metrics.collectedPaise;
    const refunded = schedule.metrics.refundedPaise;
    const net = Math.max(0, collected - refunded);

    totalOccupiedHours += dayOccupied;
    totalCapacityHours += dayCapacity;
    totalCollectedPaise += collected;
    totalRefundedPaise += refunded;

    return {
      date: schedule.date,
      label: formatCourtDate(schedule.date, { day: "numeric", month: "short" }),
      bookingCount: schedule.metrics.bookingCount,
      occupiedHours: dayOccupied,
      capacityHours: dayCapacity,
      utilizationPct: roundPct(dayOccupied, dayCapacity),
      collectedPaise: collected,
      refundedPaise: refunded,
      netRevenuePaise: net,
      noShowCount: dayNoShows,
      cancelledCount: dayCancelled,
    };
  });

  const hourlyHeatmap: HourlyUtilizationBucket[] = Array.from(
    { length: hoursPerDay },
    (_, idx) => {
      const hour = ACADEMY.openingHour + idx;
      const occupiedCourtHours = hourlyOccupied.get(hour) ?? 0;
      const capacityCourtHours = hourlyCapacity.get(hour) ?? 0;
      const utilizationPct = roundPct(occupiedCourtHours, capacityCourtHours);
      const band: HourlyUtilizationBucket["band"] =
        utilizationPct >= 65
          ? "peak"
          : utilizationPct >= 35
            ? "steady"
            : "off_peak";
      return {
        hour,
        label: formatCourtTime(slotStart(endDate, hour)),
        occupiedCourtHours,
        capacityCourtHours,
        utilizationPct,
        band,
      };
    },
  );

  const sourceMix: SourceBreakdownItem[] = Array.from(sourceStats.entries())
    .map(([source, data]) => ({
      source,
      label: SOURCE_LABELS[source],
      bookingCount: data.bookingCount,
      revenuePaise: data.revenuePaise,
      sharePct: roundPct(data.bookingCount, activeBookings),
    }))
    .sort((a, b) => b.bookingCount - a.bookingCount || b.revenuePaise - a.revenuePaise);

  const courtPerformance: CourtPerformanceItem[] = Array.from(courtMap.values())
    .map((item) => ({
      ...item,
      utilizationPct: roundPct(item.occupiedHours, item.capacityHours),
    }))
    .sort((a, b) => a.courtName.localeCompare(b.courtName));

  const vipRegularMin = Math.max(4, Math.round(windowDays * 0.25));
  const topPlayers: TopPlayerItem[] = Array.from(playerAggregates.values())
    .sort(
      (a, b) =>
        b.bookingCount - a.bookingCount ||
        b.revenuePaise - a.revenuePaise ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 6)
    .map((entry) => ({
      key: entry.key,
      name: entry.name,
      bookingCount: entry.bookingCount,
      revenuePaise: entry.revenuePaise,
      tier: entry.isMember
        ? "vip_member"
        : entry.bookingCount >= vipRegularMin
          ? "vip_regular"
          : "player",
    }));

  const monthBuckets = new Map<
    string,
    {
      monthKey: string;
      daysCount: number;
      bookingCount: number;
      occupiedHours: number;
      capacityHours: number;
      collectedPaise: number;
      refundedPaise: number;
      netRevenuePaise: number;
    }
  >();
  for (const day of dailyTrends) {
    const monthKey = day.date.slice(0, 7);
    const current = monthBuckets.get(monthKey) ?? {
      monthKey,
      daysCount: 0,
      bookingCount: 0,
      occupiedHours: 0,
      capacityHours: 0,
      collectedPaise: 0,
      refundedPaise: 0,
      netRevenuePaise: 0,
    };
    current.daysCount += 1;
    current.bookingCount += day.bookingCount;
    current.occupiedHours += day.occupiedHours;
    current.capacityHours += day.capacityHours;
    current.collectedPaise += day.collectedPaise;
    current.refundedPaise += day.refundedPaise;
    current.netRevenuePaise += day.netRevenuePaise;
    monthBuckets.set(monthKey, current);
  }
  const monthFormatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: ACADEMY.timezone,
    month: "short",
    year: "numeric",
  });
  const monthlyTrends: MonthlyTrendPoint[] = Array.from(monthBuckets.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((bucket) => ({
      ...bucket,
      label: monthFormatter.format(new Date(`${bucket.monthKey}-15T12:00:00+05:30`)),
      utilizationPct: roundPct(bucket.occupiedHours, bucket.capacityHours),
    }));

  // Membership health
  const idleThresholdDate = addDays(endDate, -5);
  const renewalThresholdDate = addDays(endDate, 5);
  const activeMembers: AcademyCustomer[] = [];
  const idleMembers: AcademyCustomer[] = [];
  const renewalRiskMembers: AcademyCustomer[] = [];
  let cancellingAtPeriodEnd = 0;
  let pastDueOrPending = 0;
  let activeTodayCount = 0;

  for (const customer of customers) {
    const active = isActivePaidMember(customer, endDate);
    if (active) {
      activeMembers.push(customer);
      if (customer.membership?.cancelAtPeriodEnd) {
        cancellingAtPeriodEnd += 1;
        renewalRiskMembers.push(customer);
      } else if (
        customer.membership?.paidThrough &&
        customer.membership.paidThrough.slice(0, 10) <= renewalThresholdDate
      ) {
        renewalRiskMembers.push(customer);
      }

      const attendedToday = customer.attendance.some(
        (entry) => entry.date === endDate,
      );
      if (attendedToday) activeTodayCount += 1;

      const recentAttendance = customer.attendance.some(
        (entry) => entry.date >= idleThresholdDate && entry.date <= endDate,
      );
      if (!recentAttendance) idleMembers.push(customer);
    } else if (
      customer.membership &&
      (customer.membership.status === "past_due" ||
        customer.membership.status === "pending")
    ) {
      pastDueOrPending += 1;
    }
  }

  const membershipHealth: MembershipHealthSummary = {
    totalCustomers: customers.length,
    activePaidMembers: activeMembers.length,
    cancellingAtPeriodEnd,
    pastDueOrPending,
    estimatedMonthlyRecurringPaise:
      activeMembers.length * ACADEMY.membershipPricePaise,
    activeTodayCount,
    idleMembersCount: idleMembers.length,
  };

  // Automation & AI-ops recommendations (human-approved WhatsApp/broadcast drafts)
  const automationDrafts: AutomationDraft[] = [];

  // 1. Off-peak slot fill opportunity
  const offPeakBuckets = hourlyHeatmap.filter(
    (b) => b.band === "off_peak" && b.capacityCourtHours > 0,
  );
  const offPeakOpenCourtHours = offPeakBuckets.reduce(
    (sum, b) => sum + Math.max(0, b.capacityCourtHours - b.occupiedCourtHours),
    0,
  );
  if (offPeakBuckets.length > 0) {
    const sortedWeakest = offPeakBuckets
      .slice()
      .sort((a, b) => a.utilizationPct - b.utilizationPct || a.hour - b.hour);
    const openSlots = offPeakOpenCourtHours;
    const recoverableSlots = Math.max(1, Math.round(openSlots * 0.25));
    const recoverablePaise = recoverableSlots * ACADEMY.courtPricePaise;
    const sampleHours = sortedWeakest
      .slice(0, 3)
      .sort((a, b) => a.hour - b.hour)
      .map((b) => b.label)
      .join(", ");
    const broadcastMessage = `Hi from ${ACADEMY.name}! Courts are wide open around ${sampleHours} IST this week (${formatMoney(ACADEMY.courtPricePaise)}/hr, ${formatMoney(ACADEMY.memberCourtPricePaise)}/hr for members). Reply or call ${ACADEMY.phone} to lock your slot on GMS Road!`;
    automationDrafts.push({
      id: "off-peak-fill",
      category: "off_peak_fill",
      priority: "high",
      title: `Fill off-peak hours (${sampleHours})`,
      summary: `${offPeakBuckets.length} open hours averaged under 35% occupancy across the ${windowDays}-day window (${openSlots} unused court-hours).`,
      impactLabel: `~${formatMoney(recoverablePaise)} recoverable at 25% fill`,
      channel: "broadcast",
      draftMessage: broadcastMessage,
      whatsappHref: null,
    });
  }

  // 2. Idle active members retention check-in
  for (const member of idleMembers.slice(0, 2)) {
    const firstName = member.name.split(/\s+/)[0] || member.name;
    const msg = `Hi ${firstName}! We missed you at ${ACADEMY.name} this week — remember your monthly membership includes 1 individual-play hour every day plus ${formatMoney(ACADEMY.memberCourtPricePaise)}/hr court bookings. Want us to hold an evening slot for you?`;
    automationDrafts.push({
      id: `idle-member-${member.id}`,
      category: "member_retention",
      priority: "high",
      title: `Check in with idle member ${member.name}`,
      summary: `Active paid member with zero recorded visits in the last 5 days (since ${formatCourtDate(idleThresholdDate)}).`,
      impactLabel: `Protects ${formatMoney(ACADEMY.membershipPricePaise)}/mo renewal`,
      recipientName: member.name,
      recipientPhone: member.phone,
      recipientEmail: member.email,
      channel: "whatsapp",
      draftMessage: msg,
      whatsappHref: buildWhatsAppHref(member.phone, msg),
    });
  }

  // 3. Renewal risk alerts
  for (const member of renewalRiskMembers.slice(0, 2)) {
    const firstName = member.name.split(/\s+/)[0] || member.name;
    const throughText = member.membership?.paidThrough
      ? formatCourtDate(member.membership.paidThrough)
      : "soon";
    const reasonText = member.membership?.cancelAtPeriodEnd
      ? `Scheduled to cancel after ${throughText}.`
      : `Paid membership period ends ${throughText}.`;
    const msg = `Hi ${firstName}, your ${ACADEMY.name} monthly membership runs through ${throughText}. Let us know if you'd like any help continuing next month or scheduling your daily sessions!`;
    automationDrafts.push({
      id: `renewal-risk-${member.id}`,
      category: "renewal_risk",
      priority: "high",
      title: `Renewal follow-up for ${member.name}`,
      summary: reasonText,
      impactLabel: `${formatMoney(ACADEMY.membershipPricePaise)}/mo at risk`,
      recipientName: member.name,
      recipientPhone: member.phone,
      recipientEmail: member.email,
      channel: "whatsapp",
      draftMessage: msg,
      whatsappHref: buildWhatsAppHref(member.phone, msg),
    });
  }

  // 4. Membership upgrade candidates
  const minUpgradeCount = Math.max(3, Math.round(windowDays * 0.2));
  const upgradeCandidates = Array.from(nonMemberBookingsByName.values())
    .filter((entry) => entry.count >= minUpgradeCount)
    .sort((a, b) => b.count - a.count)
    .slice(0, 2);

  for (const candidate of upgradeCandidates) {
    const firstName = candidate.name.split(/\s+/)[0] || candidate.name;
    const courtSavings = candidate.count * (ACADEMY.courtPricePaise - ACADEMY.memberCourtPricePaise);
    const msg = `Hi ${firstName}! Thanks for playing ${candidate.count} sessions with us at ${ACADEMY.name} recently. With our ${formatMoney(ACADEMY.membershipPricePaise)}/mo membership, courts drop to ${formatMoney(ACADEMY.memberCourtPricePaise)}/hr plus you get 1 individual-play hour every day. Happy to walk you through it next visit!`;
    automationDrafts.push({
      id: `upgrade-${candidate.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      category: "membership_upgrade",
      priority: "medium",
      title: `Pitch membership to repeat player ${candidate.name}`,
      summary: `Booked ${candidate.count} court sessions in ${windowLabel} (${formatMoney(candidate.totalPaise)} spent; would save ${formatMoney(courtSavings)} on court fees alone).`,
      impactLabel: `+${formatMoney(ACADEMY.membershipPricePaise)}/mo potential MRR`,
      recipientName: candidate.name,
      recipientPhone: candidate.customer?.phone ?? null,
      recipientEmail: candidate.customer?.email,
      channel: "whatsapp",
      draftMessage: msg,
      whatsappHref: buildWhatsAppHref(candidate.customer?.phone, msg),
    });
  }

  // 5. No-show recovery
  if (noShowBookings.length > 0) {
    const latest = noShowBookings[noShowBookings.length - 1];
    const linked = latest.customerId ? customerById.get(latest.customerId) : undefined;
    const firstName = latest.customerName.split(/\s+/)[0] || latest.customerName;
    const msg = `Hi ${firstName}, we missed you for your ${formatCourtTime(latest.startsAt)} slot on ${latest.courtName} at ${ACADEMY.name}. If plans change next time, just call ${ACADEMY.phone} ahead of time so we can help reschedule!`;
    automationDrafts.push({
      id: `no-show-${latest.id}`,
      category: "no_show_recovery",
      priority: "low",
      title: `No-show follow-up (${noShowBookings.length} in ${windowDays}d)`,
      summary: `Latest missed session: ${latest.customerName} on ${latest.courtName} (${formatCourtDate(latest.startsAt)}).`,
      impactLabel: "Reduces repeat court loss",
      recipientName: latest.customerName,
      recipientPhone: linked?.phone ?? null,
      recipientEmail: linked?.email,
      channel: "whatsapp",
      draftMessage: msg,
      whatsappHref: buildWhatsAppHref(linked?.phone, msg),
    });
  }

  const netRevenuePaise = Math.max(0, totalCollectedPaise - totalRefundedPaise);
  const settledDenominator = activeBookings + totalCancelled;

  return {
    windowDays,
    windowLabel,
    startDate,
    endDate,
    generatedAt,
    summary: {
      totalBookings,
      activeBookings,
      occupiedHours: totalOccupiedHours,
      capacityHours: totalCapacityHours,
      utilizationPct: roundPct(totalOccupiedHours, totalCapacityHours),
      collectedPaise: totalCollectedPaise,
      refundedPaise: totalRefundedPaise,
      netRevenuePaise,
      noShowRatePct: roundPct(totalNoShows, activeBookings),
      cancellationRatePct: roundPct(totalCancelled, settledDenominator),
      avgRevenuePerOccupiedHourPaise:
        totalOccupiedHours > 0
          ? Math.round(netRevenuePaise / totalOccupiedHours)
          : 0,
      directSharePct: roundPct(directCount, activeBookings),
      aggregatorSharePct: roundPct(aggregatorCount, activeBookings),
      offPeakOpenCourtHours,
    },
    dailyTrends,
    monthlyTrends,
    hourlyHeatmap,
    sourceMix,
    courtPerformance,
    topPlayers,
    membershipHealth,
    automationDrafts,
  };
}

export function answerOperatorQuestion(
  analytics: AdminAnalyticsPayload,
  question: string,
): CopilotAnswer {
  const q = question.trim().toLowerCase();

  if (q.includes("peak") || q.includes("off-peak") || q.includes("hour") || q.includes("quiet") || q.includes("empty")) {
    const sorted = analytics.hourlyHeatmap
      .slice()
      .sort((a, b) => b.utilizationPct - a.utilizationPct);
    const top = sorted.slice(0, 3);
    const bottom = sorted.slice(-3).reverse();
    return {
      headline: `Peak demand clusters around ${top.map((b) => `${b.label} (${b.utilizationPct}%)`).join(", ")}.`,
      details: [
        `Overall utilization is ${analytics.summary.utilizationPct}% (${analytics.summary.occupiedHours}/${analytics.summary.capacityHours} court-hours across ${analytics.windowDays} days).`,
        `Quietest hours: ${bottom.map((b) => `${b.label} (${b.utilizationPct}%)`).join(", ")}.`,
      ],
      suggestedAction:
        "Use the Off-Peak Slot-Fill WhatsApp broadcast draft below to target daytime academy groups or beginner clinics during quiet hours.",
    };
  }

  if (q.includes("playo") || q.includes("hudle") || q.includes("district") || q.includes("channel") || q.includes("source")) {
    const topSources = analytics.sourceMix
      .slice(0, 4)
      .map((s) => `${s.label}: ${s.bookingCount} (${s.sharePct}%)`);
    return {
      headline: `Direct channels drive ${analytics.summary.directSharePct}% of bookings; aggregators (Playo/Hudle/District) account for ${analytics.summary.aggregatorSharePct}%.`,
      details: topSources.length > 0 ? topSources : ["No settled bookings recorded in this window."],
      suggestedAction:
        analytics.summary.aggregatorSharePct >= 30
          ? "Convert repeat Playo/Hudle players to direct bookings or ₹2,500/mo memberships at check-in to retain full court margin."
          : "Direct bookings are healthy — keep promoting direct /book links and front-desk member check-ins.",
    };
  }

  if (q.includes("member") || q.includes("retention") || q.includes("churn") || q.includes("upgrade")) {
    const m = analytics.membershipHealth;
    return {
      headline: `${m.activePaidMembers} active paid members (${formatMoney(m.estimatedMonthlyRecurringPaise)}/mo MRR); ${m.idleMembersCount} idle over the last 5 days.`,
      details: [
        `${m.activeTodayCount} member(s) recorded an individual-play visit on ${formatCourtDate(analytics.endDate)}.`,
        `${m.cancellingAtPeriodEnd} set to cancel at period end; ${m.pastDueOrPending} past-due/pending.`,
      ],
      suggestedAction:
        m.idleMembersCount > 0
          ? "Send the personalized WhatsApp retention check-ins drafted below before their billing cycle renews."
          : "Member engagement is steady — focus on pitching the ₹2,500/mo plan to repeat non-member players.",
    };
  }

  if (q.includes("court")) {
    const sortedCourts = analytics.courtPerformance
      .slice()
      .sort((a, b) => b.utilizationPct - a.utilizationPct);
    const leader = sortedCourts[0];
    const trailer = sortedCourts[sortedCourts.length - 1];
    return {
      headline: leader
        ? `${leader.courtName} leads at ${leader.utilizationPct}% utilization (${formatMoney(leader.revenuePaise)}).`
        : "No court performance records in this window.",
      details: sortedCourts.map(
        (c) =>
          `${c.courtName}: ${c.occupiedHours}/${c.capacityHours} hrs (${c.utilizationPct}%) · ${formatMoney(c.revenuePaise)}`,
      ),
      suggestedAction:
        trailer && leader && leader.utilizationPct - trailer.utilizationPct >= 15
          ? `Route walk-in and Playo entries toward ${trailer.courtName} to balance surface wear across all four courts.`
          : "Court usage is balanced across all four courts.",
    };
  }

  // Default: executive revenue & health snapshot
  return {
    headline: `${formatMoney(analytics.summary.netRevenuePaise)} net revenue across ${analytics.summary.activeBookings} active bookings (${analytics.summary.utilizationPct}% utilization).`,
    details: [
      `Collected ${formatMoney(analytics.summary.collectedPaise)} · Refunded ${formatMoney(analytics.summary.refundedPaise)} · Avg ${formatMoney(analytics.summary.avgRevenuePerOccupiedHourPaise)}/occupied hour.`,
      `Direct share: ${analytics.summary.directSharePct}% · Aggregators: ${analytics.summary.aggregatorSharePct}% · No-show rate: ${analytics.summary.noShowRatePct}%.`,
      `${analytics.automationDrafts.length} actionable outreach draft(s) ready for staff review.`,
    ],
    suggestedAction:
      analytics.automationDrafts[0]?.title ??
      "Continue monitoring daily court occupancy and member attendance.",
  };
}

function escapeCsvCell(value: string | number): string {
  const raw = String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) return `"${safe.replaceAll('"', '""')}"`;
  return safe;
}

export function buildAnalyticsCsv(analytics: AdminAnalyticsPayload): string {
  const header = [
    "Date",
    "Reservations",
    "Occupied Hours",
    "Capacity Hours",
    "Utilization %",
    "Collected (INR)",
    "Refunded (INR)",
    "Net Revenue (INR)",
    "No-Shows",
    "Cancelled",
  ];
  const rows = analytics.dailyTrends.map((day) => [
    day.date,
    day.bookingCount,
    day.occupiedHours,
    day.capacityHours,
    day.utilizationPct,
    (day.collectedPaise / 100).toFixed(2),
    (day.refundedPaise / 100).toFixed(2),
    (day.netRevenuePaise / 100).toFixed(2),
    day.noShowCount,
    day.cancelledCount,
  ]);
  return [header, ...rows]
    .map((cols) => cols.map(escapeCsvCell).join(","))
    .join("\r\n");
}

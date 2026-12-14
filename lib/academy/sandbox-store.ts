import { useSyncExternalStore } from "react";
import {
  computeAcademyAnalytics,
  type AdminAnalyticsPayload,
  type AnalyticsWindowDays,
} from "@/lib/academy/analytics";
import { ACADEMY } from "@/lib/academy/config";
import type {
  AcademyAttendance,
  AcademyBlock,
  AcademyBooking,
  AcademyCourt,
  AcademyCustomer,
  AcademyMembership,
  AcademySlot,
  AcademyUser,
  AdminCustomersPayload,
  AdminSchedulePayload,
  AvailabilityPayload,
  BookingSource,
  CustomerAccountPayload,
  PaymentStatus,
  StaffBookingSource,
} from "@/lib/academy/contracts";
import type {
  AdminReconciliationPayload,
  ReconciliationResult,
} from "@/lib/academy/reconciliation-types";
import {
  parseSandboxRole,
  SANDBOX_COOKIE_NAME,
  type SandboxRole,
} from "@/lib/academy/sandbox-cookie";
import { addDays, indiaDate, slotStart } from "@/lib/academy/time";

const STORAGE_KEY = "doon-academy-club-v3";
const DEMO_PLAYER_ID = "cust-aarav";

export interface SandboxState {
  version: number;
  anchorDate: string;
  courts: AcademyCourt[];
  customers: AcademyCustomer[];
  bookings: AcademyBooking[];
  blocks: AcademyBlock[];
  reconciliation: {
    attempts: AdminReconciliationPayload["attempts"];
    refunds: AdminReconciliationPayload["refunds"];
    cancellations: AdminReconciliationPayload["cancellations"];
    webhooks: AdminReconciliationPayload["webhooks"];
  };
}

const DEMO_COURTS: AcademyCourt[] = [
  { id: "court-1", name: "Court 1", number: 1 },
  { id: "court-2", name: "Court 2", number: 2 },
  { id: "court-3", name: "Court 3", number: 3 },
  { id: "court-4", name: "Court 4", number: 4 },
];

const listeners = new Set<() => void>();
let memoryState: SandboxState | null = null;
let storeRevision = 0;

function emitChange() {
  storeRevision += 1;
  for (const listener of listeners) listener();
}

function readCookieRaw(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

function writeRoleCookie(role: SandboxRole | null) {
  if (typeof document === "undefined") return;
  if (role === null) {
    document.cookie = `${SANDBOX_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
  } else {
    document.cookie = `${SANDBOX_COOKIE_NAME}=${encodeURIComponent(role)}; Path=/; Max-Age=86400; SameSite=Lax`;
  }
}

export function getSandboxRoleClient(): SandboxRole | null {
  if (typeof document === "undefined") return null;
  return parseSandboxRole(readCookieRaw(SANDBOX_COOKIE_NAME));
}

export function subscribeSandbox(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSandboxRole(): SandboxRole | null {
  return useSyncExternalStore(
    subscribeSandbox,
    getSandboxRoleClient,
    () => null,
  );
}

export function useSandboxVersion(): number {
  return useSyncExternalStore(
    subscribeSandbox,
    () => storeRevision,
    () => 0,
  );
}

function createSeedState(today = indiaDate()): SandboxState {
  const yesterday = addDays(today, -1);
  const twoDaysAgo = addDays(today, -2);
  const threeDaysAgo = addDays(today, -3);
  const sixDaysAgo = addDays(today, -6);
  const tomorrow = addDays(today, 1);

  const customers: AcademyCustomer[] = [
    {
      id: DEMO_PLAYER_ID,
      name: "Aarav Rawat",
      email: "aarav.rawat@example.com",
      phone: "+91 98110 22101",
      note: "Weekend evening regular on Court 1 & 2.",
      membership: null,
      attendance: [],
    },
    {
      id: "cust-vikram",
      name: "Vikram Thapa",
      email: "vikram.thapa@example.com",
      phone: "+91 98110 22106",
      note: "Evening floodlights regular.",
      membership: {
        id: "mem-vikram",
        customerId: "cust-vikram",
        status: "active",
        currentPeriodStart: addDays(today, -12),
        paidThrough: addDays(today, 18),
        cancelAtPeriodEnd: false,
        subscriptionId: "sub_DpaVikram01",
      },
      attendance: [
        {
          id: "att-v-1",
          customerId: "cust-vikram",
          date: today,
          checkedInAt: slotStart(today, 7),
        },
        {
          id: "att-v-2",
          customerId: "cust-vikram",
          date: twoDaysAgo,
          checkedInAt: slotStart(twoDaysAgo, 7),
        },
      ],
    },
    {
      id: "cust-meera",
      name: "Meera Negi",
      email: "meera.negi@example.com",
      phone: "+91 98110 22102",
      note: "Active monthly member — hasn't visited in the past 6 days.",
      membership: {
        id: "mem-meera",
        customerId: "cust-meera",
        status: "active",
        currentPeriodStart: addDays(today, -20),
        paidThrough: addDays(today, 10),
        cancelAtPeriodEnd: false,
        subscriptionId: "sub_DpaMeera02",
      },
      attendance: [
        {
          id: "att-m-1",
          customerId: "cust-meera",
          date: sixDaysAgo,
          checkedInAt: slotStart(sixDaysAgo, 19),
        },
      ],
    },
    {
      id: "cust-kabir",
      name: "Kabir Bisht",
      email: "kabir.bisht@example.com",
      phone: "+91 98110 22103",
      note: "Travelling soon; set renewal to cancel at period end.",
      membership: {
        id: "mem-kabir",
        customerId: "cust-kabir",
        status: "active",
        currentPeriodStart: addDays(today, -27),
        paidThrough: addDays(today, 3),
        cancelAtPeriodEnd: true,
        subscriptionId: "sub_DpaKabir03",
      },
      attendance: [
        {
          id: "att-k-1",
          customerId: "cust-kabir",
          date: yesterday,
          checkedInAt: slotStart(yesterday, 18),
        },
      ],
    },
    {
      id: "cust-rohan",
      name: "Rohan Joshi",
      email: "rohan.joshi@example.com",
      phone: "+91 98110 22104",
      note: "Books 3–4 times a week with doubles crew — strong membership candidate.",
      membership: null,
      attendance: [],
    },
    {
      id: "cust-ananya",
      name: "Ananya Chauhan",
      email: "ananya.chauhan@example.com",
      phone: "+91 98110 22105",
      note: "Books via Playo and website.",
      membership: null,
      attendance: [],
    },
  ];

  const pattern: Array<{
    hour: number;
    courtIndex: number;
    source: BookingSource;
    customerIndex: number;
    memberRate?: boolean;
  }> = [
    { hour: 6, courtIndex: 0, source: "online", customerIndex: 1, memberRate: true },
    { hour: 7, courtIndex: 0, source: "online", customerIndex: 1, memberRate: true },
    { hour: 7, courtIndex: 1, source: "playo", customerIndex: 5 },
    { hour: 8, courtIndex: 1, source: "online", customerIndex: 4 },
    { hour: 8, courtIndex: 2, source: "walk_in", customerIndex: 5 },
    { hour: 9, courtIndex: 2, source: "phone", customerIndex: 4 },
    { hour: 16, courtIndex: 0, source: "hudle", customerIndex: 5 },
    { hour: 17, courtIndex: 1, source: "online", customerIndex: 4 },
    { hour: 18, courtIndex: 0, source: "online", customerIndex: 1, memberRate: true },
    { hour: 18, courtIndex: 1, source: "playo", customerIndex: 5 },
    { hour: 18, courtIndex: 2, source: "district", customerIndex: 4 },
    { hour: 19, courtIndex: 0, source: "online", customerIndex: 4 },
    { hour: 19, courtIndex: 1, source: "online", customerIndex: 1, memberRate: true },
    { hour: 19, courtIndex: 2, source: "playo", customerIndex: 5 },
    { hour: 20, courtIndex: 0, source: "online", customerIndex: 1, memberRate: true },
    { hour: 20, courtIndex: 1, source: "hudle", customerIndex: 5 },
    { hour: 21, courtIndex: 2, source: "phone", customerIndex: 4 },
  ];

  const bookings: AcademyBooking[] = [];
  const blocks: AcademyBlock[] = [
    {
      id: "blk-today-c4",
      courtId: DEMO_COURTS[3].id,
      startsAt: slotStart(today, 14),
      endsAt: slotStart(today, 15),
      reason: "Net tension check & surface sweep",
    },
    {
      id: "blk-prev-c4",
      courtId: DEMO_COURTS[3].id,
      startsAt: slotStart(threeDaysAgo, 13),
      endsAt: slotStart(threeDaysAgo, 15),
      reason: "Acrylic line touch-up",
    },
  ];

  // Past 13 days + today
  for (let offset = 13; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset);
    const weekday = new Date(`${date}T12:00:00+05:30`).getDay();
    const isWeekend = weekday === 0 || weekday === 6;

    pattern.forEach((slot, idx) => {
      // Keep today's evening Court 3 & 4 open so visitors always have prime slots to book
      if (offset === 0 && slot.courtIndex >= 2 && slot.hour >= 18) return;
      if (!isWeekend && (idx + offset) % 4 === 0 && slot.hour < 18) return;

      const court = DEMO_COURTS[slot.courtIndex];
      const customer = customers[slot.customerIndex];
      const amountPaise = slot.memberRate
        ? ACADEMY.memberCourtPricePaise
        : ACADEMY.courtPricePaise;
      const isNoShow = offset === 1 && idx === 6;
      const isCancelled = offset === 2 && idx === 5;
      const status: AcademyBooking["status"] = isCancelled
        ? "cancelled"
        : isNoShow
          ? "no_show"
          : offset === 0 && slot.hour >= 17
            ? "confirmed"
            : "completed";
      const refundedPaise = isCancelled ? amountPaise : 0;

      bookings.push({
        id: `DPA-${date.replaceAll("-", "")}-${String(idx + 1).padStart(2, "0")}`,
        courtId: court.id,
        courtName: court.name,
        customerId: customer.id,
        customerName: customer.name,
        startsAt: slotStart(date, slot.hour),
        endsAt: slotStart(date, slot.hour + 1),
        status,
        paymentStatus: isCancelled
          ? "refunded"
          : slot.source === "online"
            ? "paid"
            : slot.source === "walk_in"
              ? "cash"
              : "external",
        amountPaise,
        refundedPaise,
        holdExpiresAt: null,
        source: slot.source,
        reference:
          slot.source === "playo" ||
          slot.source === "hudle" ||
          slot.source === "district"
            ? `${slot.source.toUpperCase()}-${1040 + idx + offset}`
            : null,
        reason: isCancelled
          ? "Player called ahead to cancel due to rain."
          : null,
        createdAt: slotStart(date, Math.max(6, slot.hour - 2)),
      });
    });
  }

  // Give Aarav one completed past booking & one upcoming confirmed booking tomorrow
  bookings.push(
    {
      id: "DPA-PAST-901",
      courtId: DEMO_COURTS[2].id,
      courtName: DEMO_COURTS[2].name,
      customerId: DEMO_PLAYER_ID,
      customerName: "Aarav Rawat",
      startsAt: slotStart(threeDaysAgo, 20),
      endsAt: slotStart(threeDaysAgo, 21),
      status: "completed",
      paymentStatus: "paid",
      amountPaise: ACADEMY.courtPricePaise,
      refundedPaise: 0,
      holdExpiresAt: null,
      source: "online",
      reference: "pay_DpaPast901",
      reason: null,
      createdAt: slotStart(threeDaysAgo, 11),
    },
    {
      id: "DPA-NEXT-902",
      courtId: DEMO_COURTS[1].id,
      courtName: DEMO_COURTS[1].name,
      customerId: DEMO_PLAYER_ID,
      customerName: "Aarav Rawat",
      startsAt: slotStart(tomorrow, 19),
      endsAt: slotStart(tomorrow, 20),
      status: "confirmed",
      paymentStatus: "paid",
      amountPaise: ACADEMY.courtPricePaise,
      refundedPaise: 0,
      holdExpiresAt: null,
      source: "online",
      reference: "pay_DpaNext902",
      reason: null,
      createdAt: slotStart(today, 9),
    },
  );

  return {
    version: 3,
    anchorDate: today,
    courts: DEMO_COURTS,
    customers,
    bookings,
    blocks,
    reconciliation: {
      attempts: [
        {
          id: "att_DpaOrder01",
          kind: "court",
          bookingId: "DPA-NEXT-902",
          customerName: "Aarav Rawat",
          amountPaise: ACADEMY.courtPricePaise,
          providerId: "order_Dpa7721",
          status: "reconcile",
          createdAt: slotStart(today, 9),
          lastCheckedAt: null,
        },
      ],
      refunds: [
        {
          id: "ref_Dpa01",
          bookingId: `DPA-${twoDaysAgo.replaceAll("-", "")}-06`,
          customerName: "Ananya Chauhan",
          paymentId: "pay_Dpa6610",
          providerRefundId: null,
          amountPaise: ACADEMY.courtPricePaise,
          status: "pending",
          reason: "Rain cancellation approved by front desk",
          createdAt: slotStart(twoDaysAgo, 17),
          lastCheckedAt: null,
        },
      ],
      cancellations: [],
      webhooks: { failed: 0, processing: 1 },
    },
  };
}

function readState(): SandboxState {
  const today = indiaDate();
  if (typeof window === "undefined") {
    if (!memoryState || memoryState.anchorDate !== today) {
      memoryState = createSeedState(today);
    }
    return memoryState;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SandboxState;
      if (parsed && parsed.version === 3 && parsed.anchorDate === today) {
        memoryState = parsed;
        return parsed;
      }
    }
  } catch {
    // Ignore corrupt localStorage and reseed cleanly
  }
  const fresh = createSeedState(today);
  memoryState = fresh;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage quota errors
  }
  return fresh;
}

function saveState(next: SandboxState) {
  memoryState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  emitChange();
}

export function activateSandbox(role: SandboxRole) {
  writeRoleCookie(role);
  readState();
  emitChange();
}

export function switchSandboxRole(role: SandboxRole) {
  writeRoleCookie(role);
  emitChange();
}

export function exitSandbox() {
  writeRoleCookie(null);
  emitChange();
}

export function resetSandbox() {
  const fresh = createSeedState(indiaDate());
  saveState(fresh);
}

function expireStaleHolds(state: SandboxState, nowMs = Date.now()): SandboxState {
  let changed = false;
  const bookings = state.bookings.map((booking) => {
    if (
      booking.status === "held" &&
      booking.holdExpiresAt &&
      Date.parse(booking.holdExpiresAt) <= nowMs
    ) {
      changed = true;
      return {
        ...booking,
        status: "expired" as const,
        paymentStatus: "failed" as const,
      };
    }
    return booking;
  });
  return changed ? { ...state, bookings } : state;
}

function isBlockingStatus(status: AcademyBooking["status"]): boolean {
  return (
    status === "held" ||
    status === "confirmed" ||
    status === "checked_in" ||
    status === "completed" ||
    status === "no_show"
  );
}

function overlaps(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return Date.parse(aStart) < Date.parse(bEnd) && Date.parse(bStart) < Date.parse(aEnd);
}

function isMemberActiveForDate(
  membership: AcademyMembership | null,
  date: string,
): boolean {
  if (!membership || membership.status !== "active") return false;
  if (!membership.paidThrough) return true;
  return membership.paidThrough.slice(0, 10) >= date;
}

export function getSandboxCourtIdByNumber(courtNumber: number): string {
  const found = DEMO_COURTS.find((c) => c.number === courtNumber);
  return found ? found.id : DEMO_COURTS[0].id;
}

export function getSandboxAvailability(date: string): AvailabilityPayload {
  const state = expireStaleHolds(readState());
  const aarav = state.customers.find((c) => c.id === DEMO_PLAYER_ID);
  const memberRate = isMemberActiveForDate(aarav?.membership ?? null, date);
  const pricePaise = memberRate
    ? ACADEMY.memberCourtPricePaise
    : ACADEMY.courtPricePaise;

  const slots: AcademySlot[] = [];
  for (let hour = ACADEMY.openingHour; hour < ACADEMY.closingHour; hour += 1) {
    const startsAt = slotStart(date, hour);
    const endsAt = new Date(Date.parse(startsAt) + 3_600_000).toISOString();
    for (const court of state.courts) {
      const hasBooking = state.bookings.some(
        (b) =>
          b.courtId === court.id &&
          isBlockingStatus(b.status) &&
          overlaps(startsAt, endsAt, b.startsAt, b.endsAt),
      );
      const hasBlock = state.blocks.some(
        (blk) =>
          blk.courtId === court.id &&
          overlaps(startsAt, endsAt, blk.startsAt, blk.endsAt),
      );
      slots.push({
        id: `${court.id}:${date}:${hour}`,
        courtId: court.id,
        startsAt,
        endsAt,
        available: !hasBooking && !hasBlock,
        pricePaise,
      });
    }
  }

  return {
    date,
    timezone: ACADEMY.timezone,
    courts: state.courts,
    slots,
    generatedAt: new Date().toISOString(),
  };
}

export function createSandboxHold(
  courtId: string,
  startsAt: string,
): AcademyBooking {
  const state = expireStaleHolds(readState());
  const court = state.courts.find((c) => c.id === courtId);
  if (!court) throw new Error("Selected court was not found.");

  const endsAt = new Date(Date.parse(startsAt) + 3_600_000).toISOString();
  const conflict =
    state.bookings.some(
      (b) =>
        b.courtId === courtId &&
        isBlockingStatus(b.status) &&
        overlaps(startsAt, endsAt, b.startsAt, b.endsAt),
    ) ||
    state.blocks.some(
      (blk) =>
        blk.courtId === courtId &&
        overlaps(startsAt, endsAt, blk.startsAt, blk.endsAt),
    );
  if (conflict) {
    throw new Error("That court slot is no longer available.");
  }

  const aarav = state.customers.find((c) => c.id === DEMO_PLAYER_ID)!;
  const bookingDate = indiaDate(startsAt);
  const pricePaise = isMemberActiveForDate(aarav.membership, bookingDate)
    ? ACADEMY.memberCourtPricePaise
    : ACADEMY.courtPricePaise;
  const now = Date.now();
  const booking: AcademyBooking = {
    id: `DPA-${now.toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    courtId: court.id,
    courtName: court.name,
    customerId: aarav.id,
    customerName: aarav.name,
    startsAt,
    endsAt,
    status: "held",
    paymentStatus: "pending",
    amountPaise: pricePaise,
    refundedPaise: 0,
    holdExpiresAt: new Date(now + ACADEMY.holdMinutes * 60_000).toISOString(),
    source: "online",
    reference: null,
    reason: null,
    createdAt: new Date(now).toISOString(),
  };

  saveState({ ...state, bookings: [booking, ...state.bookings] });
  return booking;
}

export function confirmSandboxBookingPayment(
  bookingId: string,
  method: "upi" | "card" | "netbanking" = "upi",
): AcademyBooking {
  const state = expireStaleHolds(readState());
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target) throw new Error("Reservation was not found.");
  if (target.status === "expired" || target.status === "cancelled") {
    throw new Error("This checkout hold has expired. Choose another slot.");
  }
  if (target.status === "confirmed") return target;

  const updated: AcademyBooking = {
    ...target,
    status: "confirmed",
    paymentStatus: "paid",
    holdExpiresAt: null,
    reference: `pay_Dpa${method}_${Date.now().toString(36)}`,
  };
  saveState({
    ...state,
    bookings: state.bookings.map((b) => (b.id === bookingId ? updated : b)),
  });
  return updated;
}

export function getSandboxAccount(): CustomerAccountPayload {
  const state = expireStaleHolds(readState());
  const aarav = state.customers.find((c) => c.id === DEMO_PLAYER_ID)!;
  const user: AcademyUser = {
    id: aarav.id,
    email: aarav.email,
    name: aarav.name,
    role: "customer",
  };
  return {
    user,
    bookings: state.bookings.filter((b) => b.customerId === aarav.id),
    membership: aarav.membership,
    attendance: aarav.attendance,
    paymentMode: "live",
  };
}

export function activateSandboxMembership(): AcademyMembership {
  const state = readState();
  const today = indiaDate();
  const membership: AcademyMembership = {
    id: `mem_Dpa${Date.now().toString(36)}`,
    customerId: DEMO_PLAYER_ID,
    status: "active",
    currentPeriodStart: today,
    paidThrough: addDays(today, 30),
    cancelAtPeriodEnd: false,
    subscriptionId: `sub_Dpa${Date.now().toString(36)}`,
  };
  saveState({
    ...state,
    customers: state.customers.map((c) =>
      c.id === DEMO_PLAYER_ID ? { ...c, membership } : c,
    ),
  });
  return membership;
}

export function cancelSandboxMembershipRenewal(): AcademyMembership {
  const state = readState();
  const aarav = state.customers.find((c) => c.id === DEMO_PLAYER_ID);
  if (!aarav?.membership) throw new Error("No active membership found.");
  const updated: AcademyMembership = {
    ...aarav.membership,
    cancelAtPeriodEnd: true,
  };
  saveState({
    ...state,
    customers: state.customers.map((c) =>
      c.id === DEMO_PLAYER_ID ? { ...c, membership: updated } : c,
    ),
  });
  return updated;
}

function buildScheduleForDate(
  state: SandboxState,
  date: string,
): AdminSchedulePayload {
  const bookings = state.bookings.filter(
    (b) => indiaDate(b.startsAt) === date,
  );
  const blocks = state.blocks.filter((blk) => indiaDate(blk.startsAt) === date);

  let collectedPaise = 0;
  let refundedPaise = 0;
  let occupiedHours = 0;
  let bookingCount = 0;

  for (const b of bookings) {
    if (b.status !== "cancelled" && b.status !== "expired") {
      bookingCount += 1;
    }
    if (["confirmed", "checked_in", "completed", "no_show"].includes(b.status)) {
      occupiedHours += 1;
    }
    if (
      ["paid", "cash", "external", "refunded", "partially_refunded"].includes(
        b.paymentStatus,
      )
    ) {
      collectedPaise += b.amountPaise;
    }
    refundedPaise += b.refundedPaise;
  }

  return {
    date,
    courts: state.courts,
    bookings,
    blocks,
    metrics: {
      bookingCount,
      collectedPaise,
      refundedPaise,
      occupiedHours,
    },
    paymentMode: "live",
  };
}

export function getSandboxSchedule(date: string): AdminSchedulePayload {
  const state = expireStaleHolds(readState());
  return buildScheduleForDate(state, date);
}

export function getSandboxCustomers(): AdminCustomersPayload {
  const state = readState();
  return { customers: state.customers };
}

export function getSandboxReconciliation(): AdminReconciliationPayload {
  const state = readState();
  return {
    paymentMode: "live",
    generatedAt: new Date().toISOString(),
    attempts: state.reconciliation.attempts,
    refunds: state.reconciliation.refunds,
    cancellations: state.reconciliation.cancellations,
    webhooks: state.reconciliation.webhooks,
    instructions: [
      "Retry safely processes queued jobs; failed refunds need merchant review in Razorpay before any further refund is issued.",
      "Use the displayed order, payment or refund reference in the merchant dashboard. An unprocessed refund has not returned money to the customer.",
    ],
  };
}

export function getSandboxAnalytics(
  windowDays: AnalyticsWindowDays,
  endDate: string,
): AdminAnalyticsPayload {
  const state = expireStaleHolds(readState());
  const schedules: AdminSchedulePayload[] = [];
  for (let offset = windowDays - 1; offset >= 0; offset -= 1) {
    const date = addDays(endDate, -offset);
    schedules.push(buildScheduleForDate(state, date));
  }
  return computeAcademyAnalytics({
    schedules,
    customers: state.customers,
    windowDays,
    endDate,
  });
}

export function sandboxCreateStaffBooking(input: {
  courtId: string;
  startsAt: string;
  source: StaffBookingSource;
  customerName: string;
  customerId?: string;
  reference?: string;
  amountPaise: number;
  paymentStatus: PaymentStatus;
  reason?: string;
}): AcademyBooking {
  const state = expireStaleHolds(readState());
  const court = state.courts.find((c) => c.id === input.courtId);
  if (!court) throw new Error("Selected court was not found.");

  const endsAt = new Date(Date.parse(input.startsAt) + 3_600_000).toISOString();
  const conflict =
    state.bookings.some(
      (b) =>
        b.courtId === input.courtId &&
        isBlockingStatus(b.status) &&
        overlaps(input.startsAt, endsAt, b.startsAt, b.endsAt),
    ) ||
    state.blocks.some(
      (blk) =>
        blk.courtId === input.courtId &&
        overlaps(input.startsAt, endsAt, blk.startsAt, blk.endsAt),
    );
  if (conflict) {
    throw new Error("That court hour overlaps an existing booking or block.");
  }

  const booking: AcademyBooking = {
    id: `DPA-STF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    courtId: court.id,
    courtName: court.name,
    customerId: input.customerId ?? null,
    customerName: input.customerName,
    startsAt: input.startsAt,
    endsAt,
    status: "confirmed",
    paymentStatus: input.paymentStatus,
    amountPaise: input.amountPaise,
    refundedPaise: 0,
    holdExpiresAt: null,
    source: input.source,
    reference: input.reference ?? null,
    reason: input.reason ?? null,
    createdAt: new Date().toISOString(),
  };

  let customers = state.customers;
  if (
    input.source === "individual_play" &&
    input.amountPaise === 0 &&
    input.customerId
  ) {
    const targetDate = indiaDate(input.startsAt);
    customers = state.customers.map((c) => {
      if (c.id !== input.customerId) return c;
      if (c.attendance.some((a) => a.date === targetDate)) return c;
      const entry: AcademyAttendance = {
        id: `att-dpa-${Date.now()}`,
        customerId: c.id,
        date: targetDate,
        checkedInAt: new Date().toISOString(),
      };
      return { ...c, attendance: [...c.attendance, entry] };
    });
  }

  saveState({
    ...state,
    customers,
    bookings: [booking, ...state.bookings],
  });
  return booking;
}

export function sandboxBookingAction(
  bookingId: string,
  action: "check_in" | "complete" | "no_show" | "cancel",
  reason?: string,
  refundPaise = 0,
): AcademyBooking {
  const state = readState();
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target) throw new Error("Reservation not found.");

  let next: AcademyBooking;
  if (action === "check_in") {
    next = { ...target, status: "checked_in" };
  } else if (action === "complete") {
    next = { ...target, status: "completed" };
  } else if (action === "no_show") {
    next = { ...target, status: "no_show" };
  } else {
    const nextRefunded = Math.min(
      target.amountPaise,
      target.refundedPaise + Math.max(0, refundPaise),
    );
    const nextPayment: PaymentStatus =
      nextRefunded === 0
        ? target.paymentStatus
        : nextRefunded >= target.amountPaise
          ? "refunded"
          : "partially_refunded";
    next = {
      ...target,
      status: "cancelled",
      paymentStatus: nextPayment,
      refundedPaise: nextRefunded,
      reason: reason ?? target.reason,
    };
  }

  saveState({
    ...state,
    bookings: state.bookings.map((b) => (b.id === bookingId ? next : b)),
  });
  return next;
}

export function sandboxCreateBlock(input: {
  courtId: string;
  startsAt: string;
  endsAt: string;
  reason: string;
}): AcademyBlock {
  const state = expireStaleHolds(readState());
  const conflict =
    state.bookings.some(
      (b) =>
        b.courtId === input.courtId &&
        isBlockingStatus(b.status) &&
        overlaps(input.startsAt, input.endsAt, b.startsAt, b.endsAt),
    ) ||
    state.blocks.some(
      (blk) =>
        blk.courtId === input.courtId &&
        overlaps(input.startsAt, input.endsAt, blk.startsAt, blk.endsAt),
    );
  if (conflict) {
    throw new Error("Existing bookings overlap this maintenance window.");
  }

  const block: AcademyBlock = {
    id: `blk-${Date.now()}`,
    courtId: input.courtId,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    reason: input.reason,
  };
  saveState({ ...state, blocks: [...state.blocks, block] });
  return block;
}

export function sandboxRemoveBlock(blockId: string) {
  const state = readState();
  saveState({
    ...state,
    blocks: state.blocks.filter((b) => b.id !== blockId),
  });
}

export function sandboxSaveCustomerNote(customerId: string, note: string) {
  const state = readState();
  saveState({
    ...state,
    customers: state.customers.map((c) =>
      c.id === customerId ? { ...c, note } : c,
    ),
  });
}

export function sandboxRecordAttendance(
  customerId: string,
  date: string,
): AcademyAttendance {
  const state = readState();
  const customer = state.customers.find((c) => c.id === customerId);
  if (!customer) throw new Error("Player not found.");
  if (customer.attendance.some((a) => a.date === date)) {
    throw new Error("Today's member visit has already been recorded.");
  }
  const entry: AcademyAttendance = {
    id: `att-dpa-${Date.now()}`,
    customerId,
    date,
    checkedInAt: new Date().toISOString(),
  };
  saveState({
    ...state,
    customers: state.customers.map((c) =>
      c.id === customerId ? { ...c, attendance: [...c.attendance, entry] } : c,
    ),
  });
  return entry;
}

export function sandboxRetryReconciliation(): ReconciliationResult {
  const state = readState();
  const processed =
    state.reconciliation.attempts.length + state.reconciliation.refunds.length;
  saveState({
    ...state,
    reconciliation: {
      attempts: [],
      refunds: [],
      cancellations: [],
      webhooks: { failed: 0, processing: 0 },
    },
  });
  return { processed, failed: 0, unresolved: 0 };
}

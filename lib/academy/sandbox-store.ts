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
import { addDays, indiaDate, slotStart } from "@/lib/academy/time";

const STORAGE_KEY = "doon-academy-club-v4";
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

const GROUP_LABELS = [
  "Rajpur Doubles Crew",
  "Doon Morning Club",
  "Mussoorie Road Mixed",
  "Jakhan Rally Group",
];

const listeners = new Set<() => void>();
let memoryState: SandboxState | null = null;
let storeRevision = 0;

function emitChange() {
  storeRevision += 1;
  for (const listener of listeners) listener();
}

export function subscribeSandbox(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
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
      note: "Early morning singles & floodlight doubles.",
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
      id: "cust-priya",
      name: "Priya Sharma",
      email: "priya.sharma@example.com",
      phone: "+91 98102 44110",
      note: "Brings her own paddles; prefers Court 1 at 7 AM.",
      membership: {
        id: "mem-priya",
        customerId: "cust-priya",
        status: "active",
        currentPeriodStart: addDays(today, -9),
        paidThrough: addDays(today, 21),
        cancelAtPeriodEnd: false,
        subscriptionId: "sub_DpaPriya02",
      },
      attendance: [
        {
          id: "att-p-1",
          customerId: "cust-priya",
          date: today,
          checkedInAt: slotStart(today, 8),
        },
        {
          id: "att-p-2",
          customerId: "cust-priya",
          date: yesterday,
          checkedInAt: slotStart(yesterday, 8),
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
        subscriptionId: "sub_DpaMeera03",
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
        subscriptionId: "sub_DpaKabir04",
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
      id: "cust-harpreet",
      name: "Harpreet Singh",
      email: "harpreet.singh@example.com",
      phone: "+91 98188 55209",
      note: "Plays evening sessions with corporate doubles crew.",
      membership: {
        id: "mem-harpreet",
        customerId: "cust-harpreet",
        status: "active",
        currentPeriodStart: addDays(today, -15),
        paidThrough: addDays(today, 15),
        cancelAtPeriodEnd: false,
        subscriptionId: "sub_DpaHarpreet05",
      },
      attendance: [
        {
          id: "att-h-1",
          customerId: "cust-harpreet",
          date: yesterday,
          checkedInAt: slotStart(yesterday, 19),
        },
      ],
    },
    {
      id: "cust-devika",
      name: "Devika Kulkarni",
      email: "devika.kulkarni@example.com",
      phone: "+91 98201 77412",
      note: "Morning drill partner with Priya; pays via UPI.",
      membership: {
        id: "mem-devika",
        customerId: "cust-devika",
        status: "active",
        currentPeriodStart: addDays(today, -7),
        paidThrough: addDays(today, 23),
        cancelAtPeriodEnd: false,
        subscriptionId: "sub_DpaDevika06",
      },
      attendance: [
        {
          id: "att-d-1",
          customerId: "cust-devika",
          date: twoDaysAgo,
          checkedInAt: slotStart(twoDaysAgo, 7),
        },
      ],
    },
    {
      id: "cust-siddharth",
      name: "Siddharth Malhotra",
      email: "siddharth.m@example.com",
      phone: "+91 98104 33815",
      note: "Coach-led individual play + evening courts.",
      membership: {
        id: "mem-siddharth",
        customerId: "cust-siddharth",
        status: "active",
        currentPeriodStart: addDays(today, -11),
        paidThrough: addDays(today, 19),
        cancelAtPeriodEnd: false,
        subscriptionId: "sub_DpaSid07",
      },
      attendance: [
        {
          id: "att-s-1",
          customerId: "cust-siddharth",
          date: today,
          checkedInAt: slotStart(today, 18),
        },
      ],
    },
    {
      id: "cust-rohan",
      name: "Rohan Joshi",
      email: "rohan.joshi@example.com",
      phone: "+91 98110 22104",
      note: "Books 3–4 times a week with his doubles crew — strong membership candidate.",
      membership: null,
      attendance: [],
    },
    {
      id: "cust-ananya",
      name: "Ananya Chauhan",
      email: "ananya.chauhan@example.com",
      phone: "+91 98110 22105",
      note: "Frequent Playo & direct player — good candidate for monthly plan.",
      membership: null,
      attendance: [],
    },
    {
      id: "cust-zoya",
      name: "Zoya Khan",
      email: "zoya.khan@example.com",
      phone: "+91 98111 60921",
      note: "Plays late-evening matches 3x/week.",
      membership: null,
      attendance: [],
    },
    {
      id: "cust-neha",
      name: "Neha Verma",
      email: "neha.verma@example.com",
      phone: "+91 98114 31208",
      note: "Prefers Court 2 away from the street light.",
      membership: null,
      attendance: [],
    },
    {
      id: "cust-ishaan",
      name: "Ishaan Nair",
      email: "ishaan.nair@example.com",
      phone: "+91 98450 88219",
      note: null,
      membership: null,
      attendance: [],
    },
    {
      id: "cust-tanvi",
      name: "Tanvi Deshmukh",
      email: "tanvi.deshmukh@example.com",
      phone: "+91 98221 19034",
      note: "Needs paddle rental on walk-ins.",
      membership: null,
      attendance: [],
    },
    {
      id: "cust-nikhil",
      name: "Nikhil Bansal",
      email: "nikhil.bansal@example.com",
      phone: "+91 98119 47260",
      note: null,
      membership: null,
      attendance: [],
    },
    {
      id: "cust-riya",
      name: "Riya Sengupta",
      email: "riya.sengupta@example.com",
      phone: "+91 98301 51904",
      note: null,
      membership: null,
      attendance: [],
    },
    {
      id: "cust-aditya",
      name: "Aditya Pant",
      email: "aditya.pant@example.com",
      phone: "+91 98370 42117",
      note: "Local tournament seed.",
      membership: null,
      attendance: [],
    },
    {
      id: "cust-simran",
      name: "Simran Kaur",
      email: "simran.kaur@example.com",
      phone: "+91 98150 66302",
      note: null,
      membership: null,
      attendance: [],
    },
    {
      id: "cust-karan",
      name: "Karan Mehra",
      email: "karan.mehra@example.com",
      phone: "+91 98112 73840",
      note: null,
      membership: null,
      attendance: [],
    },
    {
      id: "cust-diya",
      name: "Diya Chatterjee",
      email: "diya.chatterjee@example.com",
      phone: "+91 98310 89415",
      note: null,
      membership: null,
      attendance: [],
    },
    {
      id: "cust-pranav",
      name: "Pranav Iyer",
      email: "pranav.iyer@example.com",
      phone: "+91 98400 12987",
      note: null,
      membership: null,
      attendance: [],
    },
    {
      id: "cust-aisha",
      name: "Aisha Siddiqui",
      email: "aisha.siddiqui@example.com",
      phone: "+91 98117 95403",
      note: null,
      membership: null,
      attendance: [],
    },
    {
      id: "cust-varun",
      name: "Varun Kapoor",
      email: "varun.kapoor@example.com",
      phone: "+91 98109 64231",
      note: null,
      membership: null,
      attendance: [],
    },
    {
      id: "cust-shreya",
      name: "Shreya Rawat",
      email: "shreya.rawat@example.com",
      phone: "+91 98371 20598",
      note: null,
      membership: null,
      attendance: [],
    },
  ];

  // 16 distinct time/court slots per day across varied hours & sources
  const slotBlueprints: Array<{
    hour: number;
    courtIndex: number;
    source: BookingSource;
    groupSlot?: boolean;
  }> = [
    { hour: 6, courtIndex: 0, source: "online" },
    { hour: 7, courtIndex: 0, source: "online" },
    { hour: 7, courtIndex: 1, source: "playo" },
    { hour: 8, courtIndex: 1, source: "online" },
    { hour: 8, courtIndex: 2, source: "walk_in", groupSlot: true },
    { hour: 9, courtIndex: 2, source: "phone" },
    { hour: 11, courtIndex: 0, source: "hudle" },
    { hour: 16, courtIndex: 1, source: "online" },
    { hour: 17, courtIndex: 0, source: "online" },
    { hour: 17, courtIndex: 2, source: "walk_in" },
    { hour: 18, courtIndex: 0, source: "online" },
    { hour: 18, courtIndex: 1, source: "playo" },
    { hour: 18, courtIndex: 2, source: "district", groupSlot: true },
    { hour: 19, courtIndex: 0, source: "online" },
    { hour: 19, courtIndex: 1, source: "online" },
    { hour: 20, courtIndex: 0, source: "online" },
    { hour: 20, courtIndex: 1, source: "hudle" },
    { hour: 21, courtIndex: 2, source: "phone" },
  ];

  // Pool of distinct non-Aarav players ordered so consecutive slots never repeat a name
  const playerPool = customers.slice(1); // 23 distinct players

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

    // Track used customer indices per day so no name repeats on the same day
    const usedToday = new Set<string>();

    slotBlueprints.forEach((slot, idx) => {
      // Keep today's Court 3 & 4 evening slots open so visitors always have open courts to book
      if (offset === 0 && slot.courtIndex >= 2 && slot.hour >= 18) return;
      if (!isWeekend && (idx + offset) % 5 === 0 && slot.hour < 17) return;

      const court = DEMO_COURTS[slot.courtIndex];
      const useGroupName =
        Boolean(slot.groupSlot) && (offset + idx) % 2 === 0;
      const poolIndex = (idx * 3 + offset * 5) % playerPool.length;
      let customer = playerPool[poolIndex];

      // Guarantee no duplicate customer on the same day
      for (let step = 0; step < playerPool.length; step += 1) {
        const candidate = playerPool[(poolIndex + step) % playerPool.length];
        if (!usedToday.has(candidate.id)) {
          customer = candidate;
          usedToday.add(candidate.id);
          break;
        }
      }

      const memberRate = customer.membership?.status === "active";
      const amountPaise = memberRate
        ? ACADEMY.memberCourtPricePaise
        : ACADEMY.courtPricePaise;
      const isNoShow = offset === 1 && idx === 5;
      const isCancelled = offset === 2 && idx === 4;
      const isCheckedInToday =
        offset === 0 && (slot.hour === 17 || slot.hour === 18);
      const status: AcademyBooking["status"] = isCancelled
        ? "cancelled"
        : isNoShow
          ? "no_show"
          : isCheckedInToday
            ? "checked_in"
            : offset === 0 && slot.hour >= 19
              ? "confirmed"
              : "completed";
      const refundedPaise = isCancelled ? amountPaise : 0;

      const displayName = useGroupName
        ? GROUP_LABELS[(offset + idx) % GROUP_LABELS.length]
        : customer.name;

      bookings.push({
        id: `DPA-${date.replaceAll("-", "")}-${String(idx + 1).padStart(2, "0")}`,
        courtId: court.id,
        courtName: court.name,
        customerId: useGroupName ? null : customer.id,
        customerName: displayName,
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

  // Ensure tomorrow also looks realistic on the schedule board while leaving Courts 3 & 4 open
  const tomorrowSlots: Array<{
    hour: number;
    courtIndex: number;
    customerId: string;
    source: BookingSource;
  }> = [
    { hour: 7, courtIndex: 0, customerId: "cust-vikram", source: "online" },
    { hour: 8, courtIndex: 1, customerId: "cust-priya", source: "online" },
    { hour: 18, courtIndex: 0, customerId: "cust-harpreet", source: "online" },
    { hour: 19, courtIndex: 1, customerId: DEMO_PLAYER_ID, source: "online" },
    { hour: 20, courtIndex: 0, customerId: "cust-rohan", source: "playo" },
  ];
  tomorrowSlots.forEach((slot, idx) => {
    const customer = customers.find((c) => c.id === slot.customerId)!;
    const isMember = customer.membership?.status === "active";
    bookings.push({
      id: `DPA-${tomorrow.replaceAll("-", "")}-T${idx + 1}`,
      courtId: DEMO_COURTS[slot.courtIndex].id,
      courtName: DEMO_COURTS[slot.courtIndex].name,
      customerId: customer.id,
      customerName: customer.name,
      startsAt: slotStart(tomorrow, slot.hour),
      endsAt: slotStart(tomorrow, slot.hour + 1),
      status: "confirmed",
      paymentStatus: slot.source === "online" ? "paid" : "external",
      amountPaise: isMember
        ? ACADEMY.memberCourtPricePaise
        : ACADEMY.courtPricePaise,
      refundedPaise: 0,
      holdExpiresAt: null,
      source: slot.source,
      reference:
        slot.source === "playo" ? `PLAYO-${2080 + idx}` : `pay_DpaTmrw${idx}`,
      reason: null,
      createdAt: slotStart(today, 9 + idx),
    });
  });

  // Give Aarav one completed past booking 3 days ago as well
  bookings.push({
    id: "DPA-PAST-901",
    courtId: DEMO_COURTS[2].id,
    courtName: DEMO_COURTS[2].name,
    customerId: DEMO_PLAYER_ID,
    customerName: "Aarav Rawat",
    startsAt: slotStart(threeDaysAgo, 21),
    endsAt: slotStart(threeDaysAgo, 22),
    status: "completed",
    paymentStatus: "paid",
    amountPaise: ACADEMY.courtPricePaise,
    refundedPaise: 0,
    holdExpiresAt: null,
    source: "online",
    reference: "pay_DpaPast901",
    reason: null,
    createdAt: slotStart(threeDaysAgo, 11),
  });

  return {
    version: 4,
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
          bookingId: `DPA-${tomorrow.replaceAll("-", "")}-T4`,
          customerName: "Aarav Rawat",
          amountPaise: ACADEMY.courtPricePaise,
          providerId: "order_Dpa7721",
          status: "reconcile",
          createdAt: slotStart(today, 12),
          lastCheckedAt: null,
        },
      ],
      refunds: [
        {
          id: "ref_Dpa01",
          bookingId: `DPA-${twoDaysAgo.replaceAll("-", "")}-05`,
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
      if (parsed && parsed.version === 4 && parsed.anchorDate === today) {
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

export function getSandboxCustomerBookingCounts(): Record<
  string,
  { count: number; spentPaise: number }
> {
  const state = expireStaleHolds(readState());
  const counts: Record<string, { count: number; spentPaise: number }> = {};
  for (const booking of state.bookings) {
    if (!booking.customerId) continue;
    if (!["confirmed", "checked_in", "completed", "no_show"].includes(booking.status)) {
      continue;
    }
    const existing = counts[booking.customerId] ?? { count: 0, spentPaise: 0 };
    existing.count += 1;
    existing.spentPaise += Math.max(0, booking.amountPaise - booking.refundedPaise);
    counts[booking.customerId] = existing;
  }
  return counts;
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

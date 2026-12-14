import {
  computeAcademyAnalytics,
  type AdminAnalyticsPayload,
  type AnalyticsWindowDays,
} from "@/lib/academy/analytics";
import { ACADEMY } from "@/lib/academy/config";
import type {
  AcademyBooking,
  AcademyCourt,
  AcademyCustomer,
  AdminSchedulePayload,
  BookingSource,
} from "@/lib/academy/contracts";
import { addDays, slotStart } from "@/lib/academy/time";

const DEMO_END_DATE = "2026-10-14";

const DEMO_COURTS: AcademyCourt[] = [
  { id: "demo-court-1", name: "Court 1", number: 1 },
  { id: "demo-court-2", name: "Court 2", number: 2 },
  { id: "demo-court-3", name: "Court 3", number: 3 },
  { id: "demo-court-4", name: "Court 4", number: 4 },
];

const DEMO_CUSTOMERS: AcademyCustomer[] = [
  {
    id: "cust-aarav",
    name: "Aarav Rawat",
    email: "aarav.rawat@example.com",
    phone: "+91 98110 22101",
    note: "Prefers Court 1 morning 7 AM sessions.",
    membership: {
      id: "mem-1",
      customerId: "cust-aarav",
      status: "active",
      currentPeriodStart: "2026-09-20",
      paidThrough: "2026-10-20",
      cancelAtPeriodEnd: false,
      subscriptionId: "sub_demo_01",
    },
    attendance: [
      { id: "att-1", customerId: "cust-aarav", date: "2026-10-14", checkedInAt: slotStart("2026-10-14", 7) },
      { id: "att-2", customerId: "cust-aarav", date: "2026-10-12", checkedInAt: slotStart("2026-10-12", 7) },
    ],
  },
  {
    id: "cust-meera",
    name: "Meera Negi",
    email: "meera.negi@example.com",
    phone: "+91 98110 22102",
    note: "Active monthly member — usually plays evenings.",
    membership: {
      id: "mem-2",
      customerId: "cust-meera",
      status: "active",
      currentPeriodStart: "2026-09-25",
      paidThrough: "2026-10-25",
      cancelAtPeriodEnd: false,
      subscriptionId: "sub_demo_02",
    },
    attendance: [
      { id: "att-3", customerId: "cust-meera", date: "2026-10-05", checkedInAt: slotStart("2026-10-05", 19) },
    ],
  },
  {
    id: "cust-kabir",
    name: "Kabir Bisht",
    email: "kabir.bisht@example.com",
    phone: "+91 98110 22103",
    note: "Travelling next week; requested cancellation at period end.",
    membership: {
      id: "mem-3",
      customerId: "cust-kabir",
      status: "active",
      currentPeriodStart: "2026-09-17",
      paidThrough: "2026-10-17",
      cancelAtPeriodEnd: true,
      subscriptionId: "sub_demo_03",
    },
    attendance: [
      { id: "att-4", customerId: "cust-kabir", date: "2026-10-13", checkedInAt: slotStart("2026-10-13", 18) },
    ],
  },
  {
    id: "cust-rohan",
    name: "Rohan Joshi",
    email: "rohan.joshi@example.com",
    phone: "+91 98110 22104",
    note: "Books 3–4 times a week with his doubles group.",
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
  {
    id: "cust-vikram",
    name: "Vikram Thapa",
    email: "vikram.thapa@example.com",
    phone: "+91 98110 22106",
    note: "Evening floodlights regular.",
    membership: {
      id: "mem-4",
      customerId: "cust-vikram",
      status: "active",
      currentPeriodStart: "2026-10-01",
      paidThrough: "2026-11-01",
      cancelAtPeriodEnd: false,
      subscriptionId: "sub_demo_04",
    },
    attendance: [
      { id: "att-5", customerId: "cust-vikram", date: "2026-10-14", checkedInAt: slotStart("2026-10-14", 20) },
      { id: "att-6", customerId: "cust-vikram", date: "2026-10-11", checkedInAt: slotStart("2026-10-11", 20) },
    ],
  },
];

const DAILY_PATTERN: Array<{
  hour: number;
  courtIndex: number;
  source: BookingSource;
  customerIndex: number;
  memberRate?: boolean;
}> = [
  { hour: 6, courtIndex: 0, source: "online", customerIndex: 0, memberRate: true },
  { hour: 7, courtIndex: 0, source: "online", customerIndex: 0, memberRate: true },
  { hour: 7, courtIndex: 1, source: "playo", customerIndex: 4 },
  { hour: 8, courtIndex: 1, source: "online", customerIndex: 3 },
  { hour: 8, courtIndex: 2, source: "walk_in", customerIndex: 4 },
  { hour: 9, courtIndex: 2, source: "phone", customerIndex: 3 },
  { hour: 16, courtIndex: 0, source: "hudle", customerIndex: 4 },
  { hour: 17, courtIndex: 1, source: "online", customerIndex: 3 },
  { hour: 18, courtIndex: 0, source: "online", customerIndex: 5, memberRate: true },
  { hour: 18, courtIndex: 1, source: "playo", customerIndex: 4 },
  { hour: 18, courtIndex: 2, source: "district", customerIndex: 3 },
  { hour: 19, courtIndex: 0, source: "online", customerIndex: 3 },
  { hour: 19, courtIndex: 1, source: "online", customerIndex: 5, memberRate: true },
  { hour: 19, courtIndex: 2, source: "playo", customerIndex: 4 },
  { hour: 19, courtIndex: 3, source: "walk_in", customerIndex: 2, memberRate: true },
  { hour: 20, courtIndex: 0, source: "online", customerIndex: 5, memberRate: true },
  { hour: 20, courtIndex: 1, source: "hudle", customerIndex: 4 },
  { hour: 20, courtIndex: 2, source: "online", customerIndex: 3 },
  { hour: 21, courtIndex: 3, source: "phone", customerIndex: 4 },
];

export function buildDemoAnalytics(
  windowDays: AnalyticsWindowDays = 14,
): AdminAnalyticsPayload {
  const schedules: AdminSchedulePayload[] = [];
  for (let offset = windowDays - 1; offset >= 0; offset -= 1) {
    const date = addDays(DEMO_END_DATE, -offset);
    const dayMod = (windowDays - offset) % 7;
    const isWeekend = dayMod === 0 || dayMod === 6;

    const bookings: AcademyBooking[] = [];
    let collectedPaise = 0;
    let refundedPaise = 0;

    DAILY_PATTERN.forEach((slot, idx) => {
      // Vary weekday vs weekend occupancy deterministically
      if (!isWeekend && (idx + offset) % 4 === 0 && slot.hour < 18) return;
      const court = DEMO_COURTS[slot.courtIndex];
      const customer = DEMO_CUSTOMERS[slot.customerIndex];
      const amountPaise = slot.memberRate
        ? ACADEMY.memberCourtPricePaise
        : ACADEMY.courtPricePaise;
      const isNoShow = offset === 1 && idx === 6;
      const isCancelled = offset === 2 && idx === 5;
      const status: AcademyBooking["status"] = isCancelled
        ? "cancelled"
        : isNoShow
          ? "no_show"
          : offset === 0 && slot.hour >= 19
            ? "confirmed"
            : "completed";
      const refunded = isCancelled ? amountPaise : 0;
      collectedPaise += amountPaise;
      refundedPaise += refunded;

      bookings.push({
        id: `demo-bk-${date}-${idx}`,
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
        refundedPaise: refunded,
        holdExpiresAt: null,
        source: slot.source,
        reference:
          slot.source === "playo" || slot.source === "hudle" || slot.source === "district"
            ? `${slot.source.toUpperCase()}-${1040 + idx + offset}`
            : null,
        reason: isCancelled ? "Player called to reschedule due to rain." : null,
        createdAt: slotStart(date, Math.max(6, slot.hour - 2)),
      });
    });

    schedules.push({
      date,
      courts: DEMO_COURTS,
      bookings,
      blocks:
        offset === 3
          ? [
              {
                id: `demo-blk-${date}`,
                courtId: DEMO_COURTS[3].id,
                startsAt: slotStart(date, 13),
                endsAt: slotStart(date, 15),
                reason: "Net tension & acrylic sweep",
              },
            ]
          : [],
      metrics: {
        bookingCount: bookings.filter((b) => b.status !== "cancelled").length,
        collectedPaise,
        refundedPaise,
        occupiedHours: bookings.filter((b) => b.status !== "cancelled").length,
      },
      paymentMode: "unconfigured",
    });
  }

  return computeAcademyAnalytics({
    schedules,
    customers: DEMO_CUSTOMERS,
    windowDays,
    endDate: DEMO_END_DATE,
    generatedAt: `${DEMO_END_DATE}T12:30:00+05:30`,
  });
}

import { describe, expect, it } from "vitest";
import {
  answerOperatorQuestion,
  buildAnalyticsCsv,
  buildWhatsAppHref,
  computeAcademyAnalytics,
} from "@/lib/academy/analytics";
import { buildDemoAnalytics } from "@/lib/academy/demo-analytics-seed";
import type { AcademyCustomer, AdminSchedulePayload } from "@/lib/academy/contracts";
import { slotStart } from "@/lib/academy/time";

describe("academy analytics & AI operations engine", () => {
  it("computes multi-day utilization excluding maintenance blocks, source mix, and automation drafts", () => {
    const courts = [
      { id: "c1", name: "Court 1", number: 1 },
      { id: "c2", name: "Court 2", number: 2 },
    ];
    const customers: AcademyCustomer[] = [
      {
        id: "m-idle",
        name: "Meera Negi",
        email: "meera@example.com",
        phone: "9811022102",
        note: null,
        membership: {
          id: "mem-1",
          customerId: "m-idle",
          status: "active",
          currentPeriodStart: "2026-09-25",
          paidThrough: "2026-10-25",
          cancelAtPeriodEnd: false,
          subscriptionId: "sub-1",
        },
        attendance: [
          {
            id: "a-1",
            customerId: "m-idle",
            date: "2026-10-01",
            checkedInAt: slotStart("2026-10-01", 19),
          },
        ],
      },
      {
        id: "m-churn",
        name: "Kabir Bisht",
        email: "kabir@example.com",
        phone: "+91 98110 22103",
        note: null,
        membership: {
          id: "mem-2",
          customerId: "m-churn",
          status: "active",
          currentPeriodStart: "2026-09-16",
          paidThrough: "2026-10-16",
          cancelAtPeriodEnd: true,
          subscriptionId: "sub-2",
        },
        attendance: [
          {
            id: "a-2",
            customerId: "m-churn",
            date: "2026-10-14",
            checkedInAt: slotStart("2026-10-14", 18),
          },
        ],
      },
      {
        id: "p-repeat",
        name: "Rohan Joshi",
        email: "rohan@example.com",
        phone: "+91 98110 22104",
        note: null,
        membership: null,
        attendance: [],
      },
    ];

    const schedules: AdminSchedulePayload[] = [
      {
        date: "2026-10-14",
        courts,
        bookings: [
          {
            id: "b1",
            courtId: "c1",
            courtName: "Court 1",
            customerId: "p-repeat",
            customerName: "Rohan Joshi",
            startsAt: slotStart("2026-10-14", 18),
            endsAt: slotStart("2026-10-14", 19),
            status: "completed",
            paymentStatus: "paid",
            amountPaise: 50_000,
            refundedPaise: 0,
            holdExpiresAt: null,
            source: "online",
            reference: null,
            reason: null,
            createdAt: slotStart("2026-10-14", 10),
          },
          {
            id: "b2",
            courtId: "c2",
            courtName: "Court 2",
            customerId: "p-repeat",
            customerName: "Rohan Joshi",
            startsAt: slotStart("2026-10-14", 19),
            endsAt: slotStart("2026-10-14", 20),
            status: "completed",
            paymentStatus: "external",
            amountPaise: 50_000,
            refundedPaise: 0,
            holdExpiresAt: null,
            source: "playo",
            reference: "PLAYO-99",
            reason: null,
            createdAt: slotStart("2026-10-14", 11),
          },
          {
            id: "b3",
            courtId: "c1",
            courtName: "Court 1",
            customerId: "p-repeat",
            customerName: "Rohan Joshi",
            startsAt: slotStart("2026-10-14", 20),
            endsAt: slotStart("2026-10-14", 21),
            status: "no_show",
            paymentStatus: "cash",
            amountPaise: 50_000,
            refundedPaise: 0,
            holdExpiresAt: null,
            source: "walk_in",
            reference: null,
            reason: null,
            createdAt: slotStart("2026-10-14", 12),
          },
          {
            id: "b4",
            courtId: "c2",
            courtName: "Court 2",
            customerId: null,
            customerName: "Walk-in Cancelled",
            startsAt: slotStart("2026-10-14", 21),
            endsAt: slotStart("2026-10-14", 22),
            status: "cancelled",
            paymentStatus: "refunded",
            amountPaise: 50_000,
            refundedPaise: 50_000,
            holdExpiresAt: null,
            source: "phone",
            reference: null,
            reason: "Rain",
            createdAt: slotStart("2026-10-14", 12),
          },
        ],
        blocks: [
          {
            id: "blk-1",
            courtId: "c1",
            startsAt: slotStart("2026-10-14", 12),
            endsAt: slotStart("2026-10-14", 14),
            reason: "Court wash",
          },
        ],
        metrics: {
          bookingCount: 3,
          collectedPaise: 200_000,
          refundedPaise: 50_000,
          occupiedHours: 3,
        },
        paymentMode: "unconfigured",
      },
    ];

    const result = computeAcademyAnalytics({
      schedules,
      customers,
      windowDays: 7,
      endDate: "2026-10-14",
      generatedAt: "2026-10-14T22:00:00+05:30",
    });

    // 2 courts * 18 hours = 36 raw hours - 2 blocked hours = 34 capacity hours
    expect(result.summary.capacityHours).toBe(34);
    expect(result.summary.occupiedHours).toBe(3);
    expect(result.summary.netRevenuePaise).toBe(150_000);
    expect(result.summary.directSharePct).toBe(67);
    expect(result.summary.aggregatorSharePct).toBe(33);
    expect(result.summary.noShowRatePct).toBe(33);
    expect(result.summary.cancellationRatePct).toBe(25);
    expect(result.hourlyHeatmap).toHaveLength(18);
    expect(result.summary.offPeakOpenCourtHours).toBeGreaterThan(0);
    expect(result.topPlayers[0]).toMatchObject({
      name: "Rohan Joshi",
      bookingCount: 3,
    });
    expect(result.membershipHealth.activePaidMembers).toBe(2);
    expect(result.membershipHealth.idleMembersCount).toBe(1);
    expect(result.membershipHealth.cancellingAtPeriodEnd).toBe(1);

    const categories = result.automationDrafts.map((d) => d.category);
    expect(categories).toContain("off_peak_fill");
    expect(categories).toContain("member_retention");
    expect(categories).toContain("renewal_risk");
    expect(categories).toContain("membership_upgrade");
    expect(categories).toContain("no_show_recovery");
  });

  it("handles empty schedules without division-by-zero NaN values", () => {
    const result = computeAcademyAnalytics({
      schedules: [],
      customers: [],
      windowDays: 7,
      endDate: "2026-10-14",
    });
    expect(result.summary.utilizationPct).toBe(0);
    expect(result.summary.avgRevenuePerOccupiedHourPaise).toBe(0);
    expect(result.summary.netRevenuePaise).toBe(0);
    expect(result.dailyTrends).toHaveLength(0);
  });

  it("normalizes Indian phone numbers into WhatsApp deep-links", () => {
    expect(buildWhatsAppHref("9811022102", "Hello court")).toBe(
      "https://wa.me/919811022102?text=Hello%20court",
    );
    expect(buildWhatsAppHref("+91 98110-22102", "Hi")).toBe(
      "https://wa.me/919811022102?text=Hi",
    );
    expect(buildWhatsAppHref("123", "Hi")).toBeNull();
    expect(buildWhatsAppHref(null, "Hi")).toBeNull();
  });

  it("answers operator copilot queries and exports CSV cleanly from demo seed", () => {
    const demo = buildDemoAnalytics(14);
    expect(demo.dailyTrends).toHaveLength(14);
    expect(demo.courtPerformance).toHaveLength(4);
    expect(demo.topPlayers.length).toBeGreaterThanOrEqual(4);
    expect(demo.automationDrafts.length).toBeGreaterThanOrEqual(3);

    const peakAnswer = answerOperatorQuestion(demo, "What are our peak hours?");
    expect(peakAnswer.headline).toContain("Peak demand");

    const channelAnswer = answerOperatorQuestion(demo, "How much comes from Playo?");
    expect(channelAnswer.headline).toContain("Direct channels");

    const memberAnswer = answerOperatorQuestion(demo, "Check member retention");
    expect(memberAnswer.headline).toContain("active paid members");

    const csv = buildAnalyticsCsv(demo);
    const lines = csv.split("\r\n");
    expect(lines[0]).toContain("Date,Reservations,Occupied Hours");
    expect(lines).toHaveLength(15);
  });
});

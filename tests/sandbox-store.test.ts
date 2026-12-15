import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ACADEMY } from "@/lib/academy/config";
import { CLUB_EPOCH_DATE } from "@/lib/academy/club-timeline-engine";
import {
  activateSandboxMembership,
  confirmSandboxBookingPayment,
  createSandboxHold,
  getSandboxAccount,
  getSandboxAnalytics,
  getSandboxAvailability,
  getSandboxCourtIdByNumber,
  getSandboxCustomerBookingCounts,
  getSandboxCustomers,
  getSandboxReconciliation,
  getSandboxSchedule,
  getSandboxSignedInUser,
  resetSandbox,
  sandboxBookingAction,
  sandboxCreateStaffBooking,
  sandboxRetryReconciliation,
  signInSandboxPlayer,
  signOutSandboxPlayer,
} from "@/lib/academy/sandbox-store";
import { addDays, indiaDate, slotStart } from "@/lib/academy/time";

describe("interactive recruiter sandbox store", () => {
  beforeEach(() => {
    resetSandbox();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("seeds 4 courts, 72 daily slots, and dynamic IST-anchored club history", () => {
    const today = indiaDate();
    const availability = getSandboxAvailability(today);
    expect(availability.courts).toHaveLength(4);
    expect(availability.slots).toHaveLength(72);

    const schedule = getSandboxSchedule(today);
    expect(schedule.bookings.length).toBeGreaterThan(0);
    expect(schedule.blocks.length).toBeGreaterThanOrEqual(1);

    // Ensure diverse non-repetitive daily players and rich 32-player club roster
    const { customers } = getSandboxCustomers();
    expect(customers.length).toBeGreaterThanOrEqual(32);
    const activeMembers = customers.filter((c) => c.membership?.status === "active");
    expect(activeMembers.length).toBeGreaterThanOrEqual(7);

    const todayNames = schedule.bookings.map((b) => b.customerName);
    expect(new Set(todayNames).size).toBe(todayNames.length);

    const counts = getSandboxCustomerBookingCounts();
    expect(Object.keys(counts).length).toBeGreaterThanOrEqual(12);
  });

  it("generates continuous history back to April 2026 and clamps future analytics", () => {
    const aprilDay = getSandboxSchedule("2026-04-15");
    expect(aprilDay.bookings.length).toBeGreaterThanOrEqual(4);
    const aprilNames = aprilDay.bookings.map((b) => b.customerName);
    expect(new Set(aprilNames).size).toBe(aprilNames.length);

    const today = indiaDate();
    const allHistory = getSandboxAnalytics("all", today);
    expect(allHistory.startDate).toBe(CLUB_EPOCH_DATE);
    expect(allHistory.endDate).toBe(today);
    expect(allHistory.windowLabel).toBe("Since Apr 2026");
    expect(allHistory.monthlyTrends.length).toBeGreaterThanOrEqual(2);

    // Asking for analytics past today clamps to today so future dates never leak into history
    const clampedFuture = getSandboxAnalytics(14, addDays(today, 25));
    expect(clampedFuture.endDate).toBe(today);

    // Actions mutate deterministic generated bookings seamlessly via delta patches
    const sampleBooking = getSandboxSchedule(addDays(today, 1)).bookings[0];
    expect(sampleBooking).toBeTruthy();
    const updated = sandboxBookingAction(sampleBooking.id, "check_in");
    expect(updated.status).toBe("checked_in");
    expect(
      getSandboxSchedule(addDays(today, 1)).bookings.find(
        (b) => b.id === sampleBooking.id,
      )?.status,
    ).toBe("checked_in");
  });

  it("unfolds pre-seeded future dates automatically as calendar time advances", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-14T10:00:00+05:30"));
    resetSandbox();
    const dayBefore = getSandboxAnalytics("all", indiaDate());
    expect(dayBefore.endDate).toBe("2026-12-14");

    vi.setSystemTime(new Date("2026-12-15T10:00:00+05:30"));
    const dayAfter = getSandboxAnalytics("all", indiaDate());
    expect(dayAfter.endDate).toBe("2026-12-15");
    expect(dayAfter.dailyTrends.length).toBe(dayBefore.dailyTrends.length + 1);
  });

  it("starts signed out, authenticates real players cleanly, and scopes bookings to the active account", () => {
    const tomorrow = addDays(indiaDate(), 1);
    const court3 = getSandboxCourtIdByNumber(3);
    const startsAt = slotStart(tomorrow, 20);

    expect(getSandboxSignedInUser()).toBeNull();
    expect(getSandboxAccount()).toBeNull();
    expect(() => createSandboxHold(court3, startsAt)).toThrow(/sign in/i);

    const user = signInSandboxPlayer({
      name: "Elena Vance",
      email: "elena@company.com",
      phone: "+91 98111 22334",
    });
    expect(user.name).toBe("Elena Vance");
    expect(getSandboxSignedInUser()?.email).toBe("elena@company.com");

    const initialAccount = getSandboxAccount();
    expect(initialAccount?.bookings).toHaveLength(0);
    expect(
      getSandboxCustomers().customers.some((c) => c.email === "elena@company.com"),
    ).toBe(true);

    const hold = createSandboxHold(court3, startsAt);
    expect(hold.status).toBe("held");
    expect(hold.customerName).toBe("Elena Vance");
    expect(hold.paymentStatus).toBe("pending");
    expect(hold.amountPaise).toBe(ACADEMY.courtPricePaise);
    expect(hold.holdExpiresAt).toBeTruthy();

    expect(() => createSandboxHold(court3, startsAt)).toThrow(
      /no longer available/i,
    );

    const confirmed = confirmSandboxBookingPayment(hold.id, "upi");
    expect(confirmed.id).toMatch(/^DPA-/);
    expect(confirmed.status).toBe("confirmed");
    expect(confirmed.paymentStatus).toBe("paid");
    expect(confirmed.holdExpiresAt).toBeNull();
    expect(confirmed.reference).toMatch(/^pay_Dpaupi_/);

    const account = getSandboxAccount();
    expect(account?.paymentMode).toBe("live");
    expect(account?.bookings.some((b) => b.id === confirmed.id)).toBe(true);

    signOutSandboxPlayer();
    expect(getSandboxSignedInUser()).toBeNull();
    expect(getSandboxAccount()).toBeNull();
  });

  it("applies ₹400 member pricing immediately after membership activation", () => {
    signInSandboxPlayer({ name: "Elena Vance", email: "elena@company.com" });
    const tomorrow = addDays(indiaDate(), 1);
    const before = getSandboxAvailability(tomorrow);
    expect(before.slots[0]?.pricePaise).toBe(ACADEMY.courtPricePaise);

    const membership = activateSandboxMembership();
    expect(membership.status).toBe("active");

    const after = getSandboxAvailability(tomorrow);
    expect(after.slots[0]?.pricePaise).toBe(ACADEMY.memberCourtPricePaise);
  });

  it("syncs staff walk-in reservations, check-ins, analytics, and payment reconciliation", () => {
    const today = indiaDate();
    const court4 = getSandboxCourtIdByNumber(4);
    const startsAt = slotStart(today, 22);

    const baselineAnalytics = getSandboxAnalytics(14, today);
    const created = sandboxCreateStaffBooking({
      courtId: court4,
      startsAt,
      source: "playo",
      customerName: "Walk-in Doubles",
      reference: "PLAYO-9901",
      amountPaise: ACADEMY.courtPricePaise,
      paymentStatus: "external",
    });
    expect(created.status).toBe("confirmed");

    const checkedIn = sandboxBookingAction(created.id, "check_in");
    expect(checkedIn.status).toBe("checked_in");

    const updatedAnalytics = getSandboxAnalytics(14, today);
    expect(updatedAnalytics.summary.activeBookings).toBe(
      baselineAnalytics.summary.activeBookings + 1,
    );
    expect(updatedAnalytics.summary.netRevenuePaise).toBe(
      baselineAnalytics.summary.netRevenuePaise + ACADEMY.courtPricePaise,
    );

    const beforeQueue = getSandboxReconciliation();
    expect(
      beforeQueue.attempts.length + beforeQueue.refunds.length,
    ).toBeGreaterThan(0);

    const result = sandboxRetryReconciliation();
    expect(result.processed).toBeGreaterThan(0);
    expect(result.failed).toBe(0);

    const afterQueue = getSandboxReconciliation();
    expect(afterQueue.attempts).toHaveLength(0);
    expect(afterQueue.refunds).toHaveLength(0);
  });
});

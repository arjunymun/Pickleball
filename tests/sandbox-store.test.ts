import { beforeEach, describe, expect, it } from "vitest";
import { ACADEMY } from "@/lib/academy/config";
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
  resetSandbox,
  sandboxBookingAction,
  sandboxCreateStaffBooking,
  sandboxRetryReconciliation,
} from "@/lib/academy/sandbox-store";
import { addDays, indiaDate, slotStart } from "@/lib/academy/time";

describe("interactive recruiter sandbox store", () => {
  beforeEach(() => {
    resetSandbox();
  });

  it("seeds 4 courts, 72 daily slots, and dynamic IST-anchored club history", () => {
    const today = indiaDate();
    const availability = getSandboxAvailability(today);
    expect(availability.courts).toHaveLength(4);
    expect(availability.slots).toHaveLength(72);

    const schedule = getSandboxSchedule(today);
    expect(schedule.bookings.length).toBeGreaterThan(0);
    expect(schedule.blocks.length).toBeGreaterThanOrEqual(1);

    // Ensure diverse non-repetitive daily players and rich 24-player club roster
    const { customers } = getSandboxCustomers();
    expect(customers.length).toBeGreaterThanOrEqual(24);
    const activeMembers = customers.filter((c) => c.membership?.status === "active");
    expect(activeMembers.length).toBeGreaterThanOrEqual(7);

    const todayNames = schedule.bookings.map((b) => b.customerName);
    expect(new Set(todayNames).size).toBe(todayNames.length);

    const counts = getSandboxCustomerBookingCounts();
    expect(Object.keys(counts).length).toBeGreaterThanOrEqual(10);
  });

  it("creates a 10-minute hold, prevents double-booking overlap, and confirms payment", () => {
    const tomorrow = addDays(indiaDate(), 1);
    const court3 = getSandboxCourtIdByNumber(3);
    const startsAt = slotStart(tomorrow, 20);

    const hold = createSandboxHold(court3, startsAt);
    expect(hold.status).toBe("held");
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
    expect(account.paymentMode).toBe("live");
    expect(account.bookings.some((b) => b.id === confirmed.id)).toBe(true);
  });

  it("applies ₹400 member pricing immediately after membership activation", () => {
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

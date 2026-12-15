import { useSyncExternalStore } from "react";
import {
  computeAcademyAnalytics,
  type AdminAnalyticsPayload,
  type AnalyticsWindowOption,
} from "@/lib/academy/analytics";
import {
  CLUB_COURTS,
  CLUB_EPOCH_DATE,
  createBaseCustomers,
  daysBetween,
  generateDeterministicDay,
} from "@/lib/academy/club-timeline-engine";
import { ACADEMY } from "@/lib/academy/config";
import type {
  AcademyAttendance,
  AcademyBlock,
  AcademyBooking,
  AcademyCustomer,
  AcademyMembership,
  AcademySlot,
  AcademyUser,
  AdminCustomersPayload,
  AdminSchedulePayload,
  AvailabilityPayload,
  CustomerAccountPayload,
  PaymentStatus,
  StaffBookingSource,
} from "@/lib/academy/contracts";
import type {
  AdminReconciliationPayload,
  ReconciliationResult,
} from "@/lib/academy/reconciliation-types";
import {
  addDays,
  hourInIndia,
  indiaDate,
  isValidDate,
  slotStart,
} from "@/lib/academy/time";

const STORAGE_KEY = "doon-academy-club-v6";

interface SandboxMutations {
  version: 6;
  activePlayerId: string | null;
  registeredPlayers: AcademyCustomer[];
  playerMemberships: Record<string, AcademyMembership | null>;
  addedBookings: AcademyBooking[];
  bookingPatches: Record<string, Partial<AcademyBooking>>;
  addedBlocks: AcademyBlock[];
  removedBlockIds: string[];
  customerNotes: Record<string, string>;
  addedAttendance: AcademyAttendance[];
  reconciliationClearedAnchor: string | null;
}

function emptyMutations(): SandboxMutations {
  return {
    version: 6,
    activePlayerId: null,
    registeredPlayers: [],
    playerMemberships: {},
    addedBookings: [],
    bookingPatches: {},
    addedBlocks: [],
    removedBlockIds: [],
    customerNotes: {},
    addedAttendance: [],
    reconciliationClearedAnchor: null,
  };
}

const listeners = new Set<() => void>();
let memoryMutations: SandboxMutations | null = null;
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

function readMutations(): SandboxMutations {
  if (typeof window === "undefined") {
    memoryMutations ??= emptyMutations();
    return memoryMutations;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SandboxMutations>;
      if (parsed && parsed.version === 6) {
        const normalized: SandboxMutations = {
          version: 6,
          activePlayerId:
            typeof parsed.activePlayerId === "string"
              ? parsed.activePlayerId
              : null,
          registeredPlayers: Array.isArray(parsed.registeredPlayers)
            ? parsed.registeredPlayers
            : [],
          playerMemberships:
            parsed.playerMemberships &&
            typeof parsed.playerMemberships === "object"
              ? parsed.playerMemberships
              : {},
          addedBookings: Array.isArray(parsed.addedBookings)
            ? parsed.addedBookings
            : [],
          bookingPatches:
            parsed.bookingPatches && typeof parsed.bookingPatches === "object"
              ? parsed.bookingPatches
              : {},
          addedBlocks: Array.isArray(parsed.addedBlocks)
            ? parsed.addedBlocks
            : [],
          removedBlockIds: Array.isArray(parsed.removedBlockIds)
            ? parsed.removedBlockIds
            : [],
          customerNotes:
            parsed.customerNotes && typeof parsed.customerNotes === "object"
              ? parsed.customerNotes
              : {},
          addedAttendance: Array.isArray(parsed.addedAttendance)
            ? parsed.addedAttendance
            : [],
          reconciliationClearedAnchor:
            parsed.reconciliationClearedAnchor ?? null,
        };
        memoryMutations = normalized;
        return normalized;
      }
    }
  } catch {
    // Ignore corrupt localStorage and start clean
  }
  const fresh = emptyMutations();
  memoryMutations = fresh;
  return fresh;
}

function saveMutations(next: SandboxMutations) {
  memoryMutations = next;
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
  saveMutations(emptyMutations());
}

function deriveDisplayName(email: string, provided?: string): string {
  const cleaned = provided?.trim();
  if (cleaned) return cleaned;
  const local = email.split("@")[0] || "Player";
  const words = local
    .replace(/[._-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "Academy Player";
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function applyBookingPatchAndExpiry(
  booking: AcademyBooking,
  patches: Record<string, Partial<AcademyBooking>>,
  nowMs: number,
): AcademyBooking {
  const patch = patches[booking.id];
  const merged = patch ? { ...booking, ...patch } : booking;
  if (
    merged.status === "held" &&
    merged.holdExpiresAt &&
    Date.parse(merged.holdExpiresAt) <= nowMs
  ) {
    return {
      ...merged,
      status: "expired",
      paymentStatus: "failed",
    };
  }
  return merged;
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
  return (
    Date.parse(aStart) < Date.parse(bEnd) && Date.parse(bStart) < Date.parse(aEnd)
  );
}

function isMemberActiveForDate(
  membership: AcademyMembership | null,
  date: string,
): boolean {
  if (!membership || membership.status !== "active") return false;
  if (!membership.paidThrough) return true;
  return membership.paidThrough.slice(0, 10) >= date;
}

function resolveCustomers(
  today: string,
  mutations: SandboxMutations,
): AcademyCustomer[] {
  const base = createBaseCustomers(today);
  const existingIds = new Set(base.map((c) => c.id));
  const combined = [
    ...mutations.registeredPlayers.filter((p) => !existingIds.has(p.id)),
    ...base,
  ];

  return combined.map((customer) => {
    const customNote = mutations.customerNotes[customer.id];
    const extraVisits = mutations.addedAttendance.filter(
      (entry) => entry.customerId === customer.id && entry.date <= today,
    );
    const seenDates = new Set(customer.attendance.map((a) => a.date));
    const mergedAttendance = [...customer.attendance];
    for (const visit of extraVisits) {
      if (!seenDates.has(visit.date)) {
        seenDates.add(visit.date);
        mergedAttendance.push(visit);
      }
    }
    mergedAttendance.sort((a, b) => a.date.localeCompare(b.date));

    const hasOverride = Object.prototype.hasOwnProperty.call(
      mutations.playerMemberships,
      customer.id,
    );
    const membership = hasOverride
      ? (mutations.playerMemberships[customer.id] ?? null)
      : customer.membership;

    return {
      ...customer,
      note: customNote !== undefined ? customNote : customer.note,
      membership,
      attendance: mergedAttendance,
    };
  });
}

function findActiveCustomer(
  today: string,
  mutations: SandboxMutations,
): AcademyCustomer | null {
  if (!mutations.activePlayerId) return null;
  const customers = resolveCustomers(today, mutations);
  return customers.find((c) => c.id === mutations.activePlayerId) ?? null;
}

export function getSandboxSignedInUser(): AcademyUser | null {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  const active = findActiveCustomer(today, mutations);
  if (!active) return null;
  return {
    id: active.id,
    email: active.email,
    name: active.name,
    role: "customer",
  };
}

export function signInSandboxPlayer(input: {
  name?: string;
  email: string;
  phone?: string;
}): AcademyUser {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const normalizedEmail = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("Enter a valid email address.");
  }

  const mutations = readMutations();
  const existingRegistered = mutations.registeredPlayers.find(
    (p) => p.email.toLowerCase() === normalizedEmail,
  );
  if (existingRegistered) {
    const trimmedName = input.name?.trim();
    const trimmedPhone = input.phone?.trim();
    const updatedPlayer: AcademyCustomer = {
      ...existingRegistered,
      name: trimmedName || existingRegistered.name,
      phone: trimmedPhone || existingRegistered.phone,
    };
    saveMutations({
      ...mutations,
      activePlayerId: updatedPlayer.id,
      registeredPlayers: mutations.registeredPlayers.map((p) =>
        p.id === updatedPlayer.id ? updatedPlayer : p,
      ),
    });
    return {
      id: updatedPlayer.id,
      email: updatedPlayer.email,
      name: updatedPlayer.name,
      role: "customer",
    };
  }

  const baseCustomers = createBaseCustomers(today);
  const existingBase = baseCustomers.find(
    (c) => c.email.toLowerCase() === normalizedEmail,
  );
  if (existingBase) {
    saveMutations({
      ...mutations,
      activePlayerId: existingBase.id,
    });
    return {
      id: existingBase.id,
      email: existingBase.email,
      name: existingBase.name,
      role: "customer",
    };
  }

  const newPlayer: AcademyCustomer = {
    id: `player-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: deriveDisplayName(normalizedEmail, input.name),
    email: normalizedEmail,
    phone: input.phone?.trim() || null,
    note: null,
    membership: null,
    attendance: [],
  };

  saveMutations({
    ...mutations,
    activePlayerId: newPlayer.id,
    registeredPlayers: [newPlayer, ...mutations.registeredPlayers],
  });

  return {
    id: newPlayer.id,
    email: newPlayer.email,
    name: newPlayer.name,
    role: "customer",
  };
}

export function signOutSandboxPlayer() {
  const mutations = readMutations();
  if (!mutations.activePlayerId) return;
  saveMutations({
    ...mutations,
    activePlayerId: null,
  });
}

function resolveDay(
  date: string,
  today: string,
  nowMs: number,
  mutations: SandboxMutations,
): AdminSchedulePayload {
  const nowHourIst = hourInIndia(new Date(nowMs).toISOString());
  const generated = generateDeterministicDay(date, today, nowHourIst);
  const removedBlocks = new Set(mutations.removedBlockIds);

  const userAddedForDate = mutations.addedBookings.filter(
    (b) => indiaDate(b.startsAt) === date,
  );
  const byId = new Map<string, AcademyBooking>();
  for (const booking of generated.bookings) {
    byId.set(
      booking.id,
      applyBookingPatchAndExpiry(booking, mutations.bookingPatches, nowMs),
    );
  }
  for (const booking of userAddedForDate) {
    byId.set(
      booking.id,
      applyBookingPatchAndExpiry(booking, mutations.bookingPatches, nowMs),
    );
  }
  const bookings = Array.from(byId.values()).sort(
    (a, b) =>
      a.startsAt.localeCompare(b.startsAt) ||
      a.courtName.localeCompare(b.courtName),
  );

  const blocks = [
    ...generated.blocks.filter((blk) => !removedBlocks.has(blk.id)),
    ...mutations.addedBlocks.filter(
      (blk) => !removedBlocks.has(blk.id) && indiaDate(blk.startsAt) === date,
    ),
  ];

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
    courts: CLUB_COURTS,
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

function resolveBookingById(
  bookingId: string,
  today: string,
  nowMs: number,
  mutations: SandboxMutations,
): AcademyBooking | null {
  const fromAdded = mutations.addedBookings.find((b) => b.id === bookingId);
  if (fromAdded) {
    return applyBookingPatchAndExpiry(
      fromAdded,
      mutations.bookingPatches,
      nowMs,
    );
  }

  const match = /^DPA-(\d{4})(\d{2})(\d{2})-/.exec(bookingId);
  if (match) {
    const parsedDate = `${match[1]}-${match[2]}-${match[3]}`;
    if (isValidDate(parsedDate)) {
      const day = resolveDay(parsedDate, today, nowMs, mutations);
      const found = day.bookings.find((b) => b.id === bookingId);
      if (found) return found;
    }
  }

  for (let offset = -14; offset <= ACADEMY.bookingWindowDays; offset += 1) {
    const day = resolveDay(addDays(today, offset), today, nowMs, mutations);
    const found = day.bookings.find((b) => b.id === bookingId);
    if (found) return found;
  }

  return null;
}

export function getSandboxCourtIdByNumber(courtNumber: number): string {
  const found = CLUB_COURTS.find((c) => c.number === courtNumber);
  return found ? found.id : CLUB_COURTS[0].id;
}

export function getSandboxAvailability(date: string): AvailabilityPayload {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  const schedule = resolveDay(date, today, nowMs, mutations);
  const activePlayer = findActiveCustomer(today, mutations);
  const memberRate = isMemberActiveForDate(
    activePlayer?.membership ?? null,
    date,
  );
  const pricePaise = memberRate
    ? ACADEMY.memberCourtPricePaise
    : ACADEMY.courtPricePaise;

  const slots: AcademySlot[] = [];
  for (let hour = ACADEMY.openingHour; hour < ACADEMY.closingHour; hour += 1) {
    const startsAt = slotStart(date, hour);
    const endsAt = new Date(Date.parse(startsAt) + 3_600_000).toISOString();
    for (const court of CLUB_COURTS) {
      const hasBooking = schedule.bookings.some(
        (b) =>
          b.courtId === court.id &&
          isBlockingStatus(b.status) &&
          overlaps(startsAt, endsAt, b.startsAt, b.endsAt),
      );
      const hasBlock = schedule.blocks.some(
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
    courts: CLUB_COURTS,
    slots,
    generatedAt: new Date(nowMs).toISOString(),
  };
}

export function createSandboxHold(
  courtId: string,
  startsAt: string,
): AcademyBooking {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const targetDate = indiaDate(startsAt);
  const mutations = readMutations();
  const activePlayer = findActiveCustomer(today, mutations);
  if (!activePlayer) {
    throw new Error("Please sign in to hold a court.");
  }

  const court = CLUB_COURTS.find((c) => c.id === courtId);
  if (!court) throw new Error("Selected court was not found.");

  const schedule = resolveDay(targetDate, today, nowMs, mutations);
  const endsAt = new Date(Date.parse(startsAt) + 3_600_000).toISOString();
  const conflict =
    schedule.bookings.some(
      (b) =>
        b.courtId === courtId &&
        isBlockingStatus(b.status) &&
        overlaps(startsAt, endsAt, b.startsAt, b.endsAt),
    ) ||
    schedule.blocks.some(
      (blk) =>
        blk.courtId === courtId &&
        overlaps(startsAt, endsAt, blk.startsAt, blk.endsAt),
    );
  if (conflict) {
    throw new Error("That court slot is no longer available.");
  }

  const pricePaise = isMemberActiveForDate(activePlayer.membership, targetDate)
    ? ACADEMY.memberCourtPricePaise
    : ACADEMY.courtPricePaise;

  const booking: AcademyBooking = {
    id: `DPA-${nowMs.toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    courtId: court.id,
    courtName: court.name,
    customerId: activePlayer.id,
    customerName: activePlayer.name,
    startsAt,
    endsAt,
    status: "held",
    paymentStatus: "pending",
    amountPaise: pricePaise,
    refundedPaise: 0,
    holdExpiresAt: new Date(nowMs + ACADEMY.holdMinutes * 60_000).toISOString(),
    source: "online",
    reference: null,
    reason: null,
    createdAt: new Date(nowMs).toISOString(),
  };

  saveMutations({
    ...mutations,
    addedBookings: [booking, ...mutations.addedBookings],
  });
  return booking;
}

export function confirmSandboxBookingPayment(
  bookingId: string,
  method: "upi" | "card" | "netbanking" = "upi",
): AcademyBooking {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  const target = resolveBookingById(bookingId, today, nowMs, mutations);
  if (!target) throw new Error("Reservation was not found.");
  if (target.status === "expired" || target.status === "cancelled") {
    throw new Error("This checkout hold has expired. Choose another slot.");
  }
  if (target.status === "confirmed") return target;

  const patch: Partial<AcademyBooking> = {
    status: "confirmed",
    paymentStatus: "paid",
    holdExpiresAt: null,
    reference: `pay_Dpa${method}_${nowMs.toString(36)}`,
  };
  saveMutations({
    ...mutations,
    bookingPatches: {
      ...mutations.bookingPatches,
      [bookingId]: { ...mutations.bookingPatches[bookingId], ...patch },
    },
  });
  return { ...target, ...patch };
}

export function getSandboxAccount(): CustomerAccountPayload | null {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  const activePlayer = findActiveCustomer(today, mutations);
  if (!activePlayer) return null;

  const user: AcademyUser = {
    id: activePlayer.id,
    email: activePlayer.email,
    name: activePlayer.name,
    role: "customer",
  };

  const bookingsById = new Map<string, AcademyBooking>();
  for (let offset = -30; offset <= ACADEMY.bookingWindowDays; offset += 1) {
    const day = resolveDay(addDays(today, offset), today, nowMs, mutations);
    for (const booking of day.bookings) {
      if (booking.customerId === activePlayer.id) {
        bookingsById.set(booking.id, booking);
      }
    }
  }
  for (const booking of mutations.addedBookings) {
    if (booking.customerId === activePlayer.id) {
      bookingsById.set(
        booking.id,
        applyBookingPatchAndExpiry(booking, mutations.bookingPatches, nowMs),
      );
    }
  }

  return {
    user,
    bookings: Array.from(bookingsById.values()).sort((a, b) =>
      b.startsAt.localeCompare(a.startsAt),
    ),
    membership: activePlayer.membership,
    attendance: activePlayer.attendance,
    paymentMode: "live",
  };
}

export function activateSandboxMembership(): AcademyMembership {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  const activePlayer = findActiveCustomer(today, mutations);
  if (!activePlayer) {
    throw new Error("Please sign in to manage membership.");
  }

  const membership: AcademyMembership = {
    id: `mem_Dpa${nowMs.toString(36)}`,
    customerId: activePlayer.id,
    status: "active",
    currentPeriodStart: today,
    paidThrough: addDays(today, 30),
    cancelAtPeriodEnd: false,
    subscriptionId: `sub_Dpa${nowMs.toString(36)}`,
  };
  saveMutations({
    ...mutations,
    playerMemberships: {
      ...mutations.playerMemberships,
      [activePlayer.id]: membership,
    },
  });
  return membership;
}

export function cancelSandboxMembershipRenewal(): AcademyMembership {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  const activePlayer = findActiveCustomer(today, mutations);
  if (!activePlayer?.membership) {
    throw new Error("No active membership found.");
  }
  const updated: AcademyMembership = {
    ...activePlayer.membership,
    cancelAtPeriodEnd: true,
  };
  saveMutations({
    ...mutations,
    playerMemberships: {
      ...mutations.playerMemberships,
      [activePlayer.id]: updated,
    },
  });
  return updated;
}

export function getSandboxSchedule(date: string): AdminSchedulePayload {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  return resolveDay(date, today, nowMs, mutations);
}

export function getSandboxCustomers(): AdminCustomersPayload {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  return { customers: resolveCustomers(today, mutations) };
}

function aggregateCountsForRange(
  startDate: string,
  endDate: string,
  today: string,
  nowMs: number,
  mutations: SandboxMutations,
): Record<string, { count: number; spentPaise: number }> {
  const counts: Record<string, { count: number; spentPaise: number }> = {};
  if (endDate < startDate) return counts;

  const span = Math.max(0, daysBetween(startDate, endDate));
  for (let i = 0; i <= span; i += 1) {
    const date = addDays(startDate, i);
    const day = resolveDay(date, today, nowMs, mutations);
    for (const booking of day.bookings) {
      if (!booking.customerId) continue;
      if (
        !["confirmed", "checked_in", "completed", "no_show"].includes(
          booking.status,
        )
      ) {
        continue;
      }
      const existing = counts[booking.customerId] ?? {
        count: 0,
        spentPaise: 0,
      };
      existing.count += 1;
      existing.spentPaise += Math.max(
        0,
        booking.amountPaise - booking.refundedPaise,
      );
      counts[booking.customerId] = existing;
    }
  }
  return counts;
}

export function getSandboxCustomerBookingCounts(
  windowDays = 30,
): Record<string, { count: number; spentPaise: number }> {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  const rawStart = addDays(today, -(windowDays - 1));
  const startDate =
    today >= CLUB_EPOCH_DATE && rawStart < CLUB_EPOCH_DATE
      ? CLUB_EPOCH_DATE
      : rawStart;
  return aggregateCountsForRange(startDate, today, today, nowMs, mutations);
}

export function getSandboxCustomerLifetimeCounts(): Record<
  string,
  { count: number; spentPaise: number }
> {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  const startDate = today >= CLUB_EPOCH_DATE ? CLUB_EPOCH_DATE : today;
  return aggregateCountsForRange(startDate, today, today, nowMs, mutations);
}

export function getSandboxReconciliation(): AdminReconciliationPayload {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const twoDaysAgo = addDays(today, -2);
  const tomorrow = addDays(today, 1);
  const mutations = readMutations();
  const cleared = mutations.reconciliationClearedAnchor === today;

  return {
    paymentMode: "live",
    generatedAt: new Date(nowMs).toISOString(),
    attempts: cleared
      ? []
      : [
          {
            id: "att_DpaOrder01",
            kind: "court",
            bookingId: `DPA-${tomorrow.replaceAll("-", "")}-04`,
            customerName: "Vikram Thapa",
            amountPaise: ACADEMY.memberCourtPricePaise,
            providerId: "order_Dpa7721",
            status: "reconcile",
            createdAt: slotStart(today, 12),
            lastCheckedAt: null,
          },
        ],
    refunds: cleared
      ? []
      : [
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
    webhooks: cleared
      ? { failed: 0, processing: 0 }
      : { failed: 0, processing: 1 },
    instructions: [
      "Retry safely processes queued jobs; failed refunds need merchant review in Razorpay before any further refund is issued.",
      "Use the displayed order, payment or refund reference in the merchant dashboard. An unprocessed refund has not returned money to the customer.",
    ],
  };
}

export function getSandboxAnalytics(
  window: AnalyticsWindowOption = 14,
  requestedEndDate?: string,
): AdminAnalyticsPayload {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  // Clamp to today so pre-seeded future slots never leak into historical analytics
  const rawEnd =
    requestedEndDate && isValidDate(requestedEndDate)
      ? requestedEndDate
      : today;
  const endDate = rawEnd > today ? today : rawEnd;

  let startDate: string;
  let windowLabel: string;
  if (window === "all") {
    startDate = endDate >= CLUB_EPOCH_DATE ? CLUB_EPOCH_DATE : endDate;
    windowLabel = "Since Apr 2026";
  } else {
    const rawStart = addDays(endDate, -(window - 1));
    startDate =
      endDate >= CLUB_EPOCH_DATE && rawStart < CLUB_EPOCH_DATE
        ? CLUB_EPOCH_DATE
        : rawStart;
    windowLabel = `${window}d`;
  }

  const mutations = readMutations();
  const customers = resolveCustomers(today, mutations);
  const totalDays = Math.max(1, daysBetween(startDate, endDate) + 1);
  const schedules: AdminSchedulePayload[] = [];
  for (let i = 0; i < totalDays; i += 1) {
    const date = addDays(startDate, i);
    schedules.push(resolveDay(date, today, nowMs, mutations));
  }

  return computeAcademyAnalytics({
    schedules,
    customers,
    windowDays: schedules.length,
    windowLabel,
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
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const targetDate = indiaDate(input.startsAt);
  const mutations = readMutations();
  const court = CLUB_COURTS.find((c) => c.id === input.courtId);
  if (!court) throw new Error("Selected court was not found.");

  const schedule = resolveDay(targetDate, today, nowMs, mutations);
  const endsAt = new Date(Date.parse(input.startsAt) + 3_600_000).toISOString();
  const conflict =
    schedule.bookings.some(
      (b) =>
        b.courtId === input.courtId &&
        isBlockingStatus(b.status) &&
        overlaps(input.startsAt, endsAt, b.startsAt, b.endsAt),
    ) ||
    schedule.blocks.some(
      (blk) =>
        blk.courtId === input.courtId &&
        overlaps(input.startsAt, endsAt, blk.startsAt, blk.endsAt),
    );
  if (conflict) {
    throw new Error("That court hour overlaps an existing booking or block.");
  }

  const booking: AcademyBooking = {
    id: `DPA-STF-${nowMs.toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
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
    createdAt: new Date(nowMs).toISOString(),
  };

  let addedAttendance = mutations.addedAttendance;
  if (
    input.source === "individual_play" &&
    input.amountPaise === 0 &&
    input.customerId
  ) {
    const customers = resolveCustomers(today, mutations);
    const customer = customers.find((c) => c.id === input.customerId);
    if (customer && !customer.attendance.some((a) => a.date === targetDate)) {
      addedAttendance = [
        ...addedAttendance,
        {
          id: `att-dpa-${nowMs}`,
          customerId: customer.id,
          date: targetDate,
          checkedInAt: new Date(nowMs).toISOString(),
        },
      ];
    }
  }

  saveMutations({
    ...mutations,
    addedAttendance,
    addedBookings: [booking, ...mutations.addedBookings],
  });
  return booking;
}

export function sandboxBookingAction(
  bookingId: string,
  action: "check_in" | "complete" | "no_show" | "cancel",
  reason?: string,
  refundPaise = 0,
): AcademyBooking {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  const target = resolveBookingById(bookingId, today, nowMs, mutations);
  if (!target) throw new Error("Reservation not found.");

  let patch: Partial<AcademyBooking>;
  if (action === "check_in") {
    patch = { status: "checked_in" };
  } else if (action === "complete") {
    patch = { status: "completed" };
  } else if (action === "no_show") {
    patch = { status: "no_show" };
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
    patch = {
      status: "cancelled",
      paymentStatus: nextPayment,
      refundedPaise: nextRefunded,
      reason: reason ?? target.reason,
    };
  }

  saveMutations({
    ...mutations,
    bookingPatches: {
      ...mutations.bookingPatches,
      [bookingId]: { ...mutations.bookingPatches[bookingId], ...patch },
    },
  });
  return { ...target, ...patch };
}

export function sandboxCreateBlock(input: {
  courtId: string;
  startsAt: string;
  endsAt: string;
  reason: string;
}): AcademyBlock {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const targetDate = indiaDate(input.startsAt);
  const mutations = readMutations();
  const schedule = resolveDay(targetDate, today, nowMs, mutations);
  const conflict =
    schedule.bookings.some(
      (b) =>
        b.courtId === input.courtId &&
        isBlockingStatus(b.status) &&
        overlaps(input.startsAt, input.endsAt, b.startsAt, b.endsAt),
    ) ||
    schedule.blocks.some(
      (blk) =>
        blk.courtId === input.courtId &&
        overlaps(input.startsAt, input.endsAt, blk.startsAt, blk.endsAt),
    );
  if (conflict) {
    throw new Error("Existing bookings overlap this maintenance window.");
  }

  const block: AcademyBlock = {
    id: `blk-${nowMs}`,
    courtId: input.courtId,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    reason: input.reason,
  };
  saveMutations({
    ...mutations,
    addedBlocks: [...mutations.addedBlocks, block],
  });
  return block;
}

export function sandboxRemoveBlock(blockId: string) {
  const mutations = readMutations();
  saveMutations({
    ...mutations,
    addedBlocks: mutations.addedBlocks.filter((b) => b.id !== blockId),
    removedBlockIds: mutations.removedBlockIds.includes(blockId)
      ? mutations.removedBlockIds
      : [...mutations.removedBlockIds, blockId],
  });
}

export function sandboxSaveCustomerNote(customerId: string, note: string) {
  const mutations = readMutations();
  saveMutations({
    ...mutations,
    customerNotes: { ...mutations.customerNotes, [customerId]: note },
  });
}

export function sandboxRecordAttendance(
  customerId: string,
  date: string,
): AcademyAttendance {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const mutations = readMutations();
  const customers = resolveCustomers(today, mutations);
  const customer = customers.find((c) => c.id === customerId);
  if (!customer) throw new Error("Player not found.");
  if (customer.attendance.some((a) => a.date === date)) {
    throw new Error("Today's member visit has already been recorded.");
  }
  const entry: AcademyAttendance = {
    id: `att-dpa-${nowMs}`,
    customerId,
    date,
    checkedInAt: new Date(nowMs).toISOString(),
  };
  saveMutations({
    ...mutations,
    addedAttendance: [...mutations.addedAttendance, entry],
  });
  return entry;
}

export function sandboxRetryReconciliation(): ReconciliationResult {
  const nowMs = Date.now();
  const today = indiaDate(new Date(nowMs));
  const current = getSandboxReconciliation();
  const processed = current.attempts.length + current.refunds.length;
  const mutations = readMutations();
  saveMutations({
    ...mutations,
    reconciliationClearedAnchor: today,
  });
  return { processed, failed: 0, unresolved: 0 };
}

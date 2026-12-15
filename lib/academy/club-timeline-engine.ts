import { ACADEMY } from "@/lib/academy/config";
import type {
  AcademyAttendance,
  AcademyBlock,
  AcademyBooking,
  AcademyCourt,
  AcademyCustomer,
  BookingSource,
} from "@/lib/academy/contracts";
import { addDays, isValidDate, slotStart } from "@/lib/academy/time";

export const CLUB_EPOCH_DATE = "2026-04-01";
export const CLUB_PLAYER_ID = "cust-aarav";

export const CLUB_COURTS: AcademyCourt[] = [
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
  "Vasant Vihar Social",
  "FRI Twilight Pickleball",
] as const;

interface SeedPlayerBlueprint {
  id: string;
  name: string;
  email: string;
  phone: string;
  note: string | null;
  weight: number;
  memberConfig?: {
    subId: string;
    joinedDate: string;
    periodOffsetDays: number;
    cancelAtPeriodEnd?: boolean;
    activeToday?: boolean;
    idleDays?: number;
  };
}

const PLAYER_BLUEPRINTS: SeedPlayerBlueprint[] = [
  {
    id: CLUB_PLAYER_ID,
    name: "Aarav Rawat",
    email: "aarav.rawat@example.com",
    phone: "+91 98110 22101",
    note: "Weekend evening regular on Court 1 & 2.",
    weight: 0,
  },
  {
    id: "cust-vikram",
    name: "Vikram Thapa",
    email: "vikram.thapa@example.com",
    phone: "+91 98110 22106",
    note: "Early morning singles & floodlight doubles.",
    weight: 4,
    memberConfig: {
      subId: "sub_DpaVikram01",
      joinedDate: "2026-04-06",
      periodOffsetDays: -12,
      activeToday: true,
    },
  },
  {
    id: "cust-priya",
    name: "Priya Sharma",
    email: "priya.sharma@example.com",
    phone: "+91 98102 44110",
    note: "Brings her own paddles; prefers Court 1 at 7 AM.",
    weight: 4,
    memberConfig: {
      subId: "sub_DpaPriya02",
      joinedDate: "2026-04-12",
      periodOffsetDays: -9,
      activeToday: true,
    },
  },
  {
    id: "cust-meera",
    name: "Meera Negi",
    email: "meera.negi@example.com",
    phone: "+91 98110 22102",
    note: "Active monthly member — hasn't visited in the past 6 days.",
    weight: 3,
    memberConfig: {
      subId: "sub_DpaMeera03",
      joinedDate: "2026-05-03",
      periodOffsetDays: -20,
      idleDays: 6,
    },
  },
  {
    id: "cust-kabir",
    name: "Kabir Bisht",
    email: "kabir.bisht@example.com",
    phone: "+91 98110 22103",
    note: "Travelling soon; set renewal to cancel at period end.",
    weight: 3,
    memberConfig: {
      subId: "sub_DpaKabir04",
      joinedDate: "2026-05-18",
      periodOffsetDays: -27,
      cancelAtPeriodEnd: true,
    },
  },
  {
    id: "cust-harpreet",
    name: "Harpreet Singh",
    email: "harpreet.singh@example.com",
    phone: "+91 98188 55209",
    note: "Plays evening sessions with corporate doubles crew.",
    weight: 3,
    memberConfig: {
      subId: "sub_DpaHarpreet05",
      joinedDate: "2026-06-08",
      periodOffsetDays: -15,
    },
  },
  {
    id: "cust-devika",
    name: "Devika Kulkarni",
    email: "devika.kulkarni@example.com",
    phone: "+91 98201 77412",
    note: "Morning drill partner with Priya; pays via UPI.",
    weight: 3,
    memberConfig: {
      subId: "sub_DpaDevika06",
      joinedDate: "2026-07-14",
      periodOffsetDays: -7,
    },
  },
  {
    id: "cust-siddharth",
    name: "Siddharth Malhotra",
    email: "siddharth.m@example.com",
    phone: "+91 98104 33815",
    note: "Coach-led individual play + evening courts.",
    weight: 3,
    memberConfig: {
      subId: "sub_DpaSid07",
      joinedDate: "2026-08-19",
      periodOffsetDays: -11,
      activeToday: true,
    },
  },
  {
    id: "cust-rohan",
    name: "Rohan Joshi",
    email: "rohan.joshi@example.com",
    phone: "+91 98110 22104",
    note: "Books 3–4 times a week with his doubles crew — strong membership candidate.",
    weight: 5,
  },
  {
    id: "cust-ananya",
    name: "Ananya Chauhan",
    email: "ananya.chauhan@example.com",
    phone: "+91 98110 22105",
    note: "Frequent Playo & direct player — good candidate for monthly plan.",
    weight: 5,
  },
  {
    id: "cust-zoya",
    name: "Zoya Khan",
    email: "zoya.khan@example.com",
    phone: "+91 98111 60921",
    note: "Plays late-evening matches 3x/week.",
    weight: 4,
  },
  {
    id: "cust-neha",
    name: "Neha Verma",
    email: "neha.verma@example.com",
    phone: "+91 98114 31208",
    note: "Prefers Court 2 away from the street light.",
    weight: 2,
  },
  {
    id: "cust-ishaan",
    name: "Ishaan Nair",
    email: "ishaan.nair@example.com",
    phone: "+91 98450 88219",
    note: null,
    weight: 2,
  },
  {
    id: "cust-tanvi",
    name: "Tanvi Deshmukh",
    email: "tanvi.deshmukh@example.com",
    phone: "+91 98221 19034",
    note: "Needs paddle rental on walk-ins.",
    weight: 2,
  },
  {
    id: "cust-nikhil",
    name: "Nikhil Bansal",
    email: "nikhil.bansal@example.com",
    phone: "+91 98119 47260",
    note: null,
    weight: 2,
  },
  {
    id: "cust-riya",
    name: "Riya Sengupta",
    email: "riya.sengupta@example.com",
    phone: "+91 98301 51904",
    note: null,
    weight: 2,
  },
  {
    id: "cust-aditya",
    name: "Aditya Pant",
    email: "aditya.pant@example.com",
    phone: "+91 98370 42117",
    note: "Local tournament seed.",
    weight: 3,
  },
  {
    id: "cust-simran",
    name: "Simran Kaur",
    email: "simran.kaur@example.com",
    phone: "+91 98150 66302",
    note: null,
    weight: 2,
  },
  {
    id: "cust-karan",
    name: "Karan Mehra",
    email: "karan.mehra@example.com",
    phone: "+91 98112 73840",
    note: null,
    weight: 2,
  },
  {
    id: "cust-diya",
    name: "Diya Chatterjee",
    email: "diya.chatterjee@example.com",
    phone: "+91 98310 89415",
    note: null,
    weight: 2,
  },
  {
    id: "cust-pranav",
    name: "Pranav Iyer",
    email: "pranav.iyer@example.com",
    phone: "+91 98400 12987",
    note: null,
    weight: 2,
  },
  {
    id: "cust-aisha",
    name: "Aisha Siddiqui",
    email: "aisha.siddiqui@example.com",
    phone: "+91 98117 95403",
    note: null,
    weight: 2,
  },
  {
    id: "cust-varun",
    name: "Varun Kapoor",
    email: "varun.kapoor@example.com",
    phone: "+91 98109 64231",
    note: null,
    weight: 2,
  },
  {
    id: "cust-shreya",
    name: "Shreya Rawat",
    email: "shreya.rawat@example.com",
    phone: "+91 98371 20598",
    note: null,
    weight: 2,
  },
  {
    id: "cust-gaurav",
    name: "Gaurav Purohit",
    email: "gaurav.purohit@example.com",
    phone: "+91 98372 44810",
    note: "Weekend mixed-doubles group organizer.",
    weight: 2,
  },
  {
    id: "cust-nandini",
    name: "Nandini Joshi",
    email: "nandini.joshi@example.com",
    phone: "+91 98971 33502",
    note: null,
    weight: 2,
  },
  {
    id: "cust-siddhant",
    name: "Siddhant Pokhriyal",
    email: "siddhant.p@example.com",
    phone: "+91 98374 60218",
    note: null,
    weight: 2,
  },
  {
    id: "cust-kavya",
    name: "Kavya Menon",
    email: "kavya.menon@example.com",
    phone: "+91 98451 77430",
    note: "Books afternoon coaching & drills.",
    weight: 2,
  },
  {
    id: "cust-arjun-b",
    name: "Arjun Bedi",
    email: "arjun.bedi@example.com",
    phone: "+91 98105 91827",
    note: null,
    weight: 2,
  },
  {
    id: "cust-mitali",
    name: "Mitali Saxena",
    email: "mitali.saxena@example.com",
    phone: "+91 98370 84912",
    note: null,
    weight: 2,
  },
  {
    id: "cust-raghav",
    name: "Raghavendra Negi",
    email: "raghav.negi@example.com",
    phone: "+91 98970 55143",
    note: "Plays late-night sessions after 9 PM.",
    weight: 2,
  },
  {
    id: "cust-tanya",
    name: "Tanya Ahluwalia",
    email: "tanya.ahluwalia@example.com",
    phone: "+91 98116 32074",
    note: null,
    weight: 2,
  },
];

interface SlotBlueprint {
  hour: number;
  courtIndex: number;
  baseProb: number;
  groupSlot?: boolean;
}

// 24 distinct slot templates across courts 1-4 covering morning, quiet midday, and prime evening
const SLOT_BLUEPRINTS: SlotBlueprint[] = [
  { hour: 6, courtIndex: 0, baseProb: 0.72 },
  { hour: 6, courtIndex: 1, baseProb: 0.45 },
  { hour: 7, courtIndex: 0, baseProb: 0.88 },
  { hour: 7, courtIndex: 1, baseProb: 0.78 },
  { hour: 7, courtIndex: 2, baseProb: 0.56 },
  { hour: 8, courtIndex: 0, baseProb: 0.76 },
  { hour: 8, courtIndex: 1, baseProb: 0.82 },
  { hour: 8, courtIndex: 2, baseProb: 0.64, groupSlot: true },
  { hour: 9, courtIndex: 2, baseProb: 0.58 },
  { hour: 10, courtIndex: 0, baseProb: 0.34 },
  { hour: 11, courtIndex: 1, baseProb: 0.38 },
  { hour: 15, courtIndex: 2, baseProb: 0.32 },
  { hour: 16, courtIndex: 1, baseProb: 0.52 },
  { hour: 17, courtIndex: 0, baseProb: 0.84 },
  { hour: 17, courtIndex: 2, baseProb: 0.68 },
  { hour: 18, courtIndex: 0, baseProb: 0.94 },
  { hour: 18, courtIndex: 1, baseProb: 0.9 },
  { hour: 18, courtIndex: 2, baseProb: 0.78, groupSlot: true },
  { hour: 19, courtIndex: 0, baseProb: 0.96 },
  { hour: 19, courtIndex: 1, baseProb: 0.93 },
  { hour: 19, courtIndex: 3, baseProb: 0.68 },
  { hour: 20, courtIndex: 0, baseProb: 0.9 },
  { hour: 20, courtIndex: 1, baseProb: 0.84 },
  { hour: 21, courtIndex: 2, baseProb: 0.7 },
];

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createPrng(seed: string): () => number {
  let state = hashSeed(seed) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function daysBetween(startDate: string, endDate: string): number {
  if (!isValidDate(startDate) || !isValidDate(endDate)) return 0;
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const endMs = Date.parse(`${endDate}T00:00:00Z`);
  return Math.round((endMs - startMs) / 86_400_000);
}

export function dateAdd(date: string, delta: number): string {
  return addDays(date, delta);
}

function monthDemandMultiplier(date: string): {
  demand: number;
  rainCancelRate: number;
} {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));

  if (year === 2026) {
    switch (month) {
      case 4:
        return { demand: 0.64, rainCancelRate: 0.03 }; // April opening ramp
      case 5:
        return { demand: 0.78, rainCancelRate: 0.03 };
      case 6:
        return { demand: 0.84, rainCancelRate: 0.04 };
      case 7:
        return { demand: 0.68, rainCancelRate: 0.08 }; // Dehradun monsoon
      case 8:
        return { demand: 0.71, rainCancelRate: 0.08 };
      case 9:
        return { demand: 0.91, rainCancelRate: 0.04 };
      case 10:
        return { demand: 0.98, rainCancelRate: 0.025 }; // Peak crisp autumn
      case 11:
        return { demand: 1.0, rainCancelRate: 0.025 };
      default:
        return { demand: 0.92, rainCancelRate: 0.03 };
    }
  }

  // 2027+ continuous seasonal curve
  if (month === 7 || month === 8) return { demand: 0.76, rainCancelRate: 0.07 };
  if (month >= 9 && month <= 11) return { demand: 1.02, rainCancelRate: 0.025 };
  if (month === 12 || month <= 2) return { demand: 0.9, rainCancelRate: 0.03 };
  return { demand: 0.95, rainCancelRate: 0.03 };
}

function buildWeightedPlayerPool(): SeedPlayerBlueprint[] {
  const weighted: SeedPlayerBlueprint[] = [];
  for (const player of PLAYER_BLUEPRINTS) {
    if (player.id === CLUB_PLAYER_ID || player.weight <= 0) continue;
    for (let i = 0; i < player.weight; i += 1) {
      weighted.push(player);
    }
  }
  return weighted;
}

const WEIGHTED_POOL = buildWeightedPlayerPool();

function pickSource(roll: number): BookingSource {
  if (roll < 0.52) return "online";
  if (roll < 0.67) return "playo";
  if (roll < 0.77) return "hudle";
  if (roll < 0.84) return "district";
  if (roll < 0.93) return "walk_in";
  return "phone";
}

function isMemberActiveOnDate(
  player: SeedPlayerBlueprint,
  date: string,
): boolean {
  if (!player.memberConfig) return false;
  return date >= player.memberConfig.joinedDate;
}

export function createBaseCustomers(today: string): AcademyCustomer[] {
  const yesterday = addDays(today, -1);
  const twoDaysAgo = addDays(today, -2);
  const threeDaysAgo = addDays(today, -3);

  return PLAYER_BLUEPRINTS.map((bp, bpIdx) => {
    const mc = bp.memberConfig;
    if (!mc) {
      return {
        id: bp.id,
        name: bp.name,
        email: bp.email,
        phone: bp.phone,
        note: bp.note,
        membership: null,
        attendance: [],
      };
    }

    const membership = {
      id: `mem-${bp.id.replace("cust-", "")}`,
      customerId: bp.id,
      status: "active" as const,
      currentPeriodStart: addDays(today, mc.periodOffsetDays),
      paidThrough: addDays(today, mc.periodOffsetDays + 30),
      cancelAtPeriodEnd: Boolean(mc.cancelAtPeriodEnd),
      subscriptionId: mc.subId,
    };

    const attendance: AcademyAttendance[] = [];
    const seenDates = new Set<string>();

    const pushAttendance = (date: string, hour: number, tag: string) => {
      if (date > today || date < CLUB_EPOCH_DATE || seenDates.has(date)) return;
      seenDates.add(date);
      attendance.push({
        id: `att-${bp.id}-${date}-${tag}`,
        customerId: bp.id,
        date,
        checkedInAt: slotStart(date, hour),
      });
    };

    if (typeof mc.idleDays === "number") {
      // Member paused visits recently (e.g. idle for 6 days -> shows in retention follow-up)
      const lastVisit = addDays(today, -mc.idleDays);
      pushAttendance(lastVisit, 19, "last");
      pushAttendance(addDays(lastVisit, -3), 19, "prev1");
      pushAttendance(addDays(lastVisit, -7), 18, "prev2");
    } else {
      if (mc.activeToday) {
        pushAttendance(today, 7 + (bpIdx % 2), "today");
      }
      if (bp.id === "cust-priya" || bp.id === "cust-kabir" || bp.id === "cust-harpreet") {
        pushAttendance(yesterday, 8 + (bpIdx % 11), "yest");
      }
      if (bp.id === "cust-vikram" || bp.id === "cust-devika") {
        pushAttendance(twoDaysAgo, 7, "two");
      }
      if (bp.id === "cust-harpreet" || bp.id === "cust-siddharth") {
        pushAttendance(threeDaysAgo, 18, "three");
      }
    }

    // Backfill realistic historical member attendance from join date through idle boundary
    const maxHistoricalOffset = mc.idleDays ? -(mc.idleDays + 4) : -4;
    const endHist = addDays(today, maxHistoricalOffset);
    const joinStart = mc.joinedDate > CLUB_EPOCH_DATE ? mc.joinedDate : CLUB_EPOCH_DATE;
    if (endHist >= joinStart) {
      const span = daysBetween(joinStart, endHist);
      for (let d = 0; d <= span; d += 3) {
        const candidateDate = addDays(joinStart, d + ((bpIdx + d) % 2));
        if (candidateDate <= endHist) {
          pushAttendance(candidateDate, bpIdx % 2 === 0 ? 7 : 18, "hist");
        }
      }
    }

    attendance.sort((a, b) => a.date.localeCompare(b.date));

    return {
      id: bp.id,
      name: bp.name,
      email: bp.email,
      phone: bp.phone,
      note: bp.note,
      membership,
      attendance,
    };
  });
}

export function generateDeterministicDay(
  date: string,
  today: string,
  nowHourIst: number,
): { bookings: AcademyBooking[]; blocks: AcademyBlock[] } {
  if (!isValidDate(date) || date < CLUB_EPOCH_DATE) {
    return { bookings: [], blocks: [] };
  }

  const daysAhead = daysBetween(today, date);
  // Future dates outside the active booking window remain hidden until time advances
  if (daysAhead > ACADEMY.bookingWindowDays) {
    return { bookings: [], blocks: [] };
  }

  const rand = createPrng(`dpa-club-v5:${date}`);
  const weekday = new Date(`${date}T12:00:00+05:30`).getDay();
  const isWeekend = weekday === 0 || weekday === 6;
  const isFriday = weekday === 5;
  const seasonal = monthDemandMultiplier(date);
  const weekdayBoost = isWeekend ? 1.18 : isFriday ? 1.1 : 0.94;
  const compactDate = date.replaceAll("-", "");

  const bookings: AcademyBooking[] = [];
  const blocks: AcademyBlock[] = [];
  const usedPlayerIds = new Set<string>();
  const usedGroupNames = new Set<string>();
  const occupiedKeys = new Set<string>();

  const threeDaysAgo = addDays(today, -3);
  const tomorrow = addDays(today, 1);

  const reserveSlot = (courtId: string, hour: number, booking: AcademyBooking) => {
    const key = `${courtId}:${hour}`;
    if (occupiedKeys.has(key)) return;
    occupiedKeys.add(key);
    bookings.push(booking);
  };

  // Pin Aarav Rawat's recent completed booking (-3d) & upcoming tomorrow booking (+1d)
  if (date === threeDaysAgo) {
    const start = slotStart(date, 21);
    const end = slotStart(date, 22);
    usedPlayerIds.add(CLUB_PLAYER_ID);
    reserveSlot(CLUB_COURTS[2].id, 21, {
      id: "DPA-PAST-901",
      courtId: CLUB_COURTS[2].id,
      courtName: CLUB_COURTS[2].name,
      customerId: CLUB_PLAYER_ID,
      customerName: "Aarav Rawat",
      startsAt: start,
      endsAt: end,
      status: "completed",
      paymentStatus: "paid",
      amountPaise: ACADEMY.courtPricePaise,
      refundedPaise: 0,
      holdExpiresAt: null,
      source: "online",
      reference: "pay_DpaPast901",
      reason: null,
      createdAt: slotStart(date, 11),
    });
  }

  if (date === tomorrow) {
    const aaravTomorrowStart = slotStart(tomorrow, 19);
    usedPlayerIds.add(CLUB_PLAYER_ID);
    reserveSlot(CLUB_COURTS[1].id, 19, {
      id: `DPA-${compactDate}-T4`,
      courtId: CLUB_COURTS[1].id,
      courtName: CLUB_COURTS[1].name,
      customerId: CLUB_PLAYER_ID,
      customerName: "Aarav Rawat",
      startsAt: aaravTomorrowStart,
      endsAt: slotStart(tomorrow, 20),
      status: "confirmed",
      paymentStatus: "paid",
      amountPaise: ACADEMY.courtPricePaise,
      refundedPaise: 0,
      holdExpiresAt: null,
      source: "online",
      reference: "pay_DpaTmrw04",
      reason: null,
      createdAt: slotStart(today, 12),
    });
  }

  // Today maintenance block on Court 4 at 14:00 IST
  if (date === today) {
    blocks.push({
      id: `blk-${compactDate}-c4`,
      courtId: CLUB_COURTS[3].id,
      startsAt: slotStart(date, 14),
      endsAt: slotStart(date, 15),
      reason: "Net tension check & surface sweep",
    });
  } else if (daysAhead < 0 && hashSeed(date) % 6 === 0) {
    // Periodic historical maintenance block in off-peak afternoon hours
    blocks.push({
      id: `blk-${compactDate}-c4`,
      courtId: CLUB_COURTS[3].id,
      startsAt: slotStart(date, 13),
      endsAt: slotStart(date, 15),
      reason:
        hashSeed(date) % 12 === 0
          ? "Acrylic line touch-up"
          : "LED floodlight alignment & surface wash",
    });
  }

  // Advance booking fill decay for future dates inside the 14-day window
  const advanceScale =
    daysAhead <= 0
      ? 1
      : daysAhead === 1
        ? 0.42
        : daysAhead <= 3
          ? 0.28
          : daysAhead <= 7
            ? 0.16
            : 0.08;

  SLOT_BLUEPRINTS.forEach((slot, idx) => {
    const court = CLUB_COURTS[slot.courtIndex];
    if (occupiedKeys.has(`${court.id}:${slot.hour}`)) return;

    // Keep today & tomorrow Courts 3 & 4 evening slots open so online guests can always book
    if ((daysAhead === 0 || daysAhead === 1) && slot.courtIndex >= 2 && slot.hour >= 18) {
      rand();
      rand();
      rand();
      rand();
      return;
    }

    // Avoid generating a booking overlapping an existing block
    const blockConflict = blocks.some(
      (blk) =>
        blk.courtId === court.id &&
        Date.parse(slotStart(date, slot.hour)) < Date.parse(blk.endsAt) &&
        Date.parse(slotStart(date, slot.hour + 1)) > Date.parse(blk.startsAt),
    );
    if (blockConflict) return;

    const probRoll = rand();
    const sourceRoll = rand();
    const playerRoll = rand();
    const outcomeRoll = rand();

    const probability = Math.min(
      0.97,
      slot.baseProb * seasonal.demand * weekdayBoost * advanceScale,
    );
    if (probRoll > probability) return;

    // Pick unique player or group name for this calendar day
    const startOffset = Math.floor(playerRoll * WEIGHTED_POOL.length);
    let chosenPlayer: SeedPlayerBlueprint | null = null;
    for (let step = 0; step < WEIGHTED_POOL.length; step += 1) {
      const candidate = WEIGHTED_POOL[(startOffset + step) % WEIGHTED_POOL.length];
      if (!usedPlayerIds.has(candidate.id)) {
        chosenPlayer = candidate;
        break;
      }
    }

    const useGroup = Boolean(slot.groupSlot) && outcomeRoll > 0.55;
    let displayName = chosenPlayer?.name ?? GROUP_LABELS[idx % GROUP_LABELS.length];
    let customerId: string | null = chosenPlayer?.id ?? null;

    if (useGroup) {
      const groupCandidate = GROUP_LABELS[(idx + Math.floor(outcomeRoll * 10)) % GROUP_LABELS.length];
      if (!usedGroupNames.has(groupCandidate)) {
        usedGroupNames.add(groupCandidate);
        displayName = groupCandidate;
        customerId = null;
      }
    }

    if (customerId && chosenPlayer) {
      usedPlayerIds.add(chosenPlayer.id);
    } else if (!useGroup && !chosenPlayer) {
      return;
    }

    const source = pickSource(sourceRoll);
    const memberRate = chosenPlayer ? isMemberActiveOnDate(chosenPlayer, date) : false;
    const amountPaise = memberRate ? ACADEMY.memberCourtPricePaise : ACADEMY.courtPricePaise;

    let status: AcademyBooking["status"] = "completed";
    if (daysAhead > 0) {
      status = "confirmed";
    } else if (daysAhead === 0) {
      if (slot.hour < nowHourIst - 1) {
        status = "completed";
      } else if (slot.hour === nowHourIst || slot.hour === nowHourIst - 1) {
        status = "checked_in";
      } else {
        status = "confirmed";
      }
    } else {
      // Past date (< today): realistic mix of completed, minor cancellations & no-shows
      if (outcomeRoll < seasonal.rainCancelRate) {
        status = "cancelled";
      } else if (outcomeRoll < seasonal.rainCancelRate + 0.025) {
        status = "no_show";
      } else {
        status = "completed";
      }
    }

    const isCancelled = status === "cancelled";
    const paymentStatus: AcademyBooking["paymentStatus"] = isCancelled
      ? "refunded"
      : source === "online"
        ? "paid"
        : source === "walk_in"
          ? "cash"
          : "external";

    const refundedPaise = isCancelled ? amountPaise : 0;
    const refNumber = 1000 + (hashSeed(`${date}:${idx}`) % 8900);

    reserveSlot(court.id, slot.hour, {
      id: `DPA-${compactDate}-${String(idx + 1).padStart(2, "0")}`,
      courtId: court.id,
      courtName: court.name,
      customerId,
      customerName: displayName,
      startsAt: slotStart(date, slot.hour),
      endsAt: slotStart(date, slot.hour + 1),
      status,
      paymentStatus,
      amountPaise,
      refundedPaise,
      holdExpiresAt: null,
      source,
      reference:
        source === "playo" || source === "hudle" || source === "district"
          ? `${source.toUpperCase()}-${refNumber}`
          : source === "online"
            ? `pay_Dpa${compactDate.slice(2)}${String(idx + 1).padStart(2, "0")}`
            : null,
      reason: isCancelled
        ? seasonal.rainCancelRate >= 0.06
          ? "Cancelled ahead due to wet court weather."
          : "Player rescheduled before start time."
        : null,
      createdAt:
        daysAhead > 0
          ? slotStart(today, Math.min(22, 8 + (idx % 12)))
          : slotStart(date, Math.max(6, slot.hour - 2)),
    });
  });

  // Guarantee today's visible sample always includes varied active daytime & evening players
  if (daysAhead === 0 && bookings.length < 6) {
    const fallbacks = [
      { hour: 7, courtIndex: 0, playerIdx: 1, source: "online" as const },
      { hour: 8, courtIndex: 1, playerIdx: 2, source: "online" as const },
      { hour: 17, courtIndex: 0, playerIdx: 8, source: "walk_in" as const },
      { hour: 18, courtIndex: 1, playerIdx: 5, source: "playo" as const },
      { hour: 19, courtIndex: 0, playerIdx: 9, source: "online" as const },
      { hour: 20, courtIndex: 1, playerIdx: 10, source: "hudle" as const },
    ];
    fallbacks.forEach((item, fIdx) => {
      const court = CLUB_COURTS[item.courtIndex];
      const player = PLAYER_BLUEPRINTS[item.playerIdx];
      if (!player || usedPlayerIds.has(player.id) || occupiedKeys.has(`${court.id}:${item.hour}`)) {
        return;
      }
      usedPlayerIds.add(player.id);
      const memberRate = isMemberActiveOnDate(player, date);
      reserveSlot(court.id, item.hour, {
        id: `DPA-${compactDate}-FB${fIdx + 1}`,
        courtId: court.id,
        courtName: court.name,
        customerId: player.id,
        customerName: player.name,
        startsAt: slotStart(date, item.hour),
        endsAt: slotStart(date, item.hour + 1),
        status:
          item.hour < nowHourIst - 1
            ? "completed"
            : item.hour <= nowHourIst
              ? "checked_in"
              : "confirmed",
        paymentStatus:
          item.source === "online"
            ? "paid"
            : item.source === "walk_in"
              ? "cash"
              : "external",
        amountPaise: memberRate
          ? ACADEMY.memberCourtPricePaise
          : ACADEMY.courtPricePaise,
        refundedPaise: 0,
        holdExpiresAt: null,
        source: item.source,
        reference: item.source === "online" ? `pay_DpaLive${fIdx + 1}` : null,
        reason: null,
        createdAt: slotStart(date, Math.max(6, item.hour - 2)),
      });
    });
  }

  bookings.sort(
    (a, b) =>
      a.startsAt.localeCompare(b.startsAt) || a.courtName.localeCompare(b.courtName),
  );

  return { bookings, blocks };
}

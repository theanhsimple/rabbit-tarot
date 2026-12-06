/**
 * Schedule & catch-up engine (pure; no I/O, no framework imports).
 *
 * Rules
 * - Timezone Asia/Ho_Chi_Minh (UTC+7, no daylight saving).
 * - Mission N is scheduled on 05/12/2026 + (N − 1) days and opens at 22:00
 *   local time on that date. Day 20 is always 24/12/2026, the hard deadline.
 * - On its own date a mission is "today's mission". Once its date has
 *   passed and it is neither completed nor skipped, it becomes catch-up.
 *   Nothing is reset, deleted or completed automatically.
 * - The primary card shows the oldest catch-up first, then today's mission.
 *   On 24/12 Day 20 always comes first so the ending is never pushed out.
 */

export const GAME_SCHEDULE = {
  title: "A Little Game for Two",
  startDate: "2026-12-05",
  endDate: "2026-12-24",
  timezone: "Asia/Ho_Chi_Minh",
  utcOffsetMinutes: 7 * 60,
  activationHour: 22,
  totalDays: 20,
} as const;

export type ProgressStatus = "pending" | "in_progress" | "completed" | "skipped";

const DAY_MS = 86_400_000;
const OFFSET_MS = GAME_SCHEDULE.utcOffsetMinutes * 60_000;

/** "YYYY-MM-DD" of `now` in the game timezone. */
export function localDateKey(now: Date): string {
  return new Date(now.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

function keyToUtcMidnight(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Whole days from `a` to `b` (both "YYYY-MM-DD"). */
export function daysBetween(a: string, b: string): number {
  return Math.round((keyToUtcMidnight(b) - keyToUtcMidnight(a)) / DAY_MS);
}

export function addDays(key: string, days: number): string {
  return new Date(keyToUtcMidnight(key) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Scheduled local date of mission `day` (1-based). */
export function scheduledDate(day: number): string {
  return addDays(GAME_SCHEDULE.startDate, day - 1);
}

/** The instant a date's 22:00 local time happens. */
export function activationInstant(dateKey: string): Date {
  return new Date(
    keyToUtcMidnight(dateKey) + GAME_SCHEDULE.activationHour * 3_600_000 - OFFSET_MS,
  );
}

export function unlockAt(day: number): Date {
  return activationInstant(scheduledDate(day));
}

/** Mission day scheduled for a local date, or null outside the journey. */
export function dayForDate(dateKey: string): number | null {
  const day = daysBetween(GAME_SCHEDULE.startDate, dateKey) + 1;
  return day >= 1 && day <= GAME_SCHEDULE.totalDays ? day : null;
}

export function isDone(status: ProgressStatus | undefined): boolean {
  return status === "completed" || status === "skipped";
}

export type Availability = "locked" | "open";

export interface ScheduledMission {
  id: string;
  day: number;
  date: string;
  unlockAt: string;
  availability: Availability;
  isToday: boolean;
  isCatchUp: boolean;
  status: ProgressStatus;
}

export type JourneyPhase = "before" | "active" | "finale" | "ended";

export interface JourneySnapshot {
  now: string;
  today: string;
  phase: JourneyPhase;
  /** Mission scheduled for today's date (null before/after the journey) */
  todayDay: number | null;
  todayOpen: boolean;
  /** Day shown in the dashboard headline (DAY 08 / 20) */
  headlineDay: number;
  daysRemaining: number;
  missions: ScheduledMission[];
  /** Catch-up mission ids, oldest first */
  catchUp: string[];
  /** Mission the Daily Mission Card leads with */
  primary: string | null;
  /** What comes after the primary card (usually today's mission) */
  upNext: string | null;
  /** Next 22:00 activation still to come, ISO */
  nextActivation: string | null;
  counts: {
    total: number;
    completed: number;
    skipped: number;
    /** Open, not done, not catch-up (today's mission) */
    pending: number;
    catchUp: number;
    locked: number;
  };
  /** Recap section is shown from 24/12 regardless of progress */
  finaleVisible: boolean;
}

export function missionId(day: number): string {
  return `day-${String(day).padStart(2, "0")}`;
}

export function computeJourney(
  now: Date,
  statuses: Partial<Record<string, ProgressStatus>>,
): JourneySnapshot {
  const today = localDateKey(now);
  const todayDay = dayForDate(today);
  const sinceStart = daysBetween(GAME_SCHEDULE.startDate, today);
  const phase: JourneyPhase =
    sinceStart < 0
      ? "before"
      : today > GAME_SCHEDULE.endDate
        ? "ended"
        : today === GAME_SCHEDULE.endDate
          ? "finale"
          : "active";

  const missions: ScheduledMission[] = [];
  for (let day = 1; day <= GAME_SCHEDULE.totalDays; day++) {
    const id = missionId(day);
    const date = scheduledDate(day);
    const opens = unlockAt(day);
    const availability: Availability = now.getTime() >= opens.getTime() ? "open" : "locked";
    const status = statuses[id] ?? "pending";
    missions.push({
      id,
      day,
      date,
      unlockAt: opens.toISOString(),
      availability,
      isToday: date === today,
      isCatchUp: availability === "open" && date < today && !isDone(status),
      status,
    });
  }

  const catchUp = missions.filter((m) => m.isCatchUp).map((m) => m.id);
  const todayMission = missions.find((m) => m.isToday) ?? null;
  const todayOpen = todayMission?.availability === "open";
  const todayPlayable = !!todayMission && todayOpen && !isDone(todayMission.status);

  let primary: string | null = null;
  let upNext: string | null = null;
  const finalMission = missions[missions.length - 1];
  if (phase === "finale" && finalMission.availability === "open" && !isDone(finalMission.status)) {
    primary = finalMission.id;
    upNext = catchUp[0] ?? null;
  } else if (catchUp.length > 0) {
    primary = catchUp[0];
    upNext = todayMission && !isDone(todayMission.status) ? todayMission.id : (catchUp[1] ?? null);
  } else if (todayPlayable) {
    primary = todayMission.id;
  } else if (todayMission && !todayOpen) {
    // Today's mission is still waiting for 22:00
    upNext = todayMission.id;
  }

  let nextActivation: string | null = null;
  const nextLocked = missions.find((m) => m.availability === "locked");
  if (nextLocked) nextActivation = nextLocked.unlockAt;

  const completed = missions.filter((m) => m.status === "completed").length;
  const skipped = missions.filter((m) => m.status === "skipped").length;
  const locked = missions.filter((m) => m.availability === "locked").length;
  const pending = missions.filter(
    (m) => m.availability === "open" && !isDone(m.status) && !m.isCatchUp,
  ).length;

  const headlineDay =
    phase === "before" ? 0 : phase === "ended" ? GAME_SCHEDULE.totalDays : (todayDay ?? 0);

  return {
    now: now.toISOString(),
    today,
    phase,
    todayDay,
    todayOpen,
    headlineDay,
    daysRemaining: Math.max(0, daysBetween(today, GAME_SCHEDULE.endDate)),
    missions,
    catchUp,
    primary,
    upNext,
    nextActivation,
    counts: {
      total: GAME_SCHEDULE.totalDays,
      completed,
      skipped,
      pending,
      catchUp: catchUp.length,
      locked,
    },
    finaleVisible: phase === "finale" || phase === "ended",
  };
}

/** A mission can take answers once it has opened. */
export function isPlayable(day: number, now: Date): boolean {
  return day >= 1 && day <= GAME_SCHEDULE.totalDays && now.getTime() >= unlockAt(day).getTime();
}

/** "06/12" style label for a date key. */
export function shortDate(key: string): string {
  const [, m, d] = key.split("-");
  return `${d}/${m}`;
}

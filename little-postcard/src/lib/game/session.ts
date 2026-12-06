import "server-only";
import { cookies } from "next/headers";
import { hashAccessCode, normalizeAccessCode } from "./access-code";
import { getGameStore } from "./store";
import type { GameRecord, ParticipantRecord } from "./types";

export const GAME_PATH = "/a-little-game-for-two";
const COOKIE = "lp_game_access";
const MAX_AGE = 60 * 60 * 24 * 60; // 60 days, well past 24/12

export interface PlayerSession {
  game: GameRecord;
  participant: ParticipantRecord;
}

/** Looks up a player by invitation code. Revoked players get null. */
export async function findPlayerByCode(input: string): Promise<PlayerSession | null> {
  const code = normalizeAccessCode(input);
  if (!code) return null;
  const store = await getGameStore();
  const participant = await store.findParticipantByCodeHash(hashAccessCode(code));
  if (!participant || participant.revoked_at) return null;
  const game = await store.getActiveGame();
  if (!game || game.id !== participant.game_id) return null;
  return { game, participant };
}

/** The current player from the access cookie, or null for visitors. */
export async function getPlayerSession(): Promise<PlayerSession | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  return value ? findPlayerByCode(value) : null;
}

export async function requirePlayer(): Promise<PlayerSession> {
  const session = await getPlayerSession();
  if (!session) throw new AccessError();
  return session;
}

export class AccessError extends Error {
  constructor() {
    super("Bạn cần mã mời để tham gia hành trình này.");
  }
}

export const accessCookie = {
  name: COOKIE,
  options: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: GAME_PATH,
    maxAge: MAX_AGE,
  },
};

/** Current time, with an override for QA in non-production builds only. */
export function gameNow(): Date {
  const override = process.env.GAME_NOW;
  if (override && process.env.NODE_ENV !== "production") {
    const t = new Date(override);
    if (!Number.isNaN(t.getTime())) return t;
  }
  return new Date();
}

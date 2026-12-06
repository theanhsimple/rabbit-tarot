"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import * as service from "@/lib/game/service";
import type { ActionResult } from "@/lib/game/service";
import {
  AccessError,
  accessCookie,
  findPlayerByCode,
  gameNow,
  getPlayerSession,
  type PlayerSession,
} from "@/lib/game/session";
import type { CheckinInput, ResponseInput } from "@/lib/game/validation";

/** Runs an action for the signed-in player and refreshes the page data. */
async function asPlayer<T>(
  fn: (session: PlayerSession, now: Date) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    const session = await getPlayerSession();
    if (!session) throw new AccessError();
    const result = await fn(session, gameNow());
    if (result.ok) refresh();
    return result;
  } catch (error) {
    if (error instanceof AccessError) return { ok: false, error: error.message };
    console.error("[little-game]", error);
    return { ok: false, error: "Có gì đó chưa ổn khi lưu. Bạn thử lại sau ít phút nhé." };
  }
}

export interface JoinState {
  error?: string;
}

export async function joinWithCode(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const code = String(formData.get("code") ?? "");
  try {
    const session = await findPlayerByCode(code);
    if (!session) {
      return { error: "Mã này chưa đúng hoặc đã được thu hồi. Bạn kiểm tra lại giúp mình nhé." };
    }
    (await cookies()).set(accessCookie.name, code.trim().toUpperCase(), accessCookie.options);
  } catch (error) {
    console.error("[little-game]", error);
    return { error: "Hành trình đang tạm thời chưa mở được. Bạn thử lại sau ít phút nhé." };
  }
  refresh();
  return {};
}

export async function leaveJourney(): Promise<void> {
  (await cookies()).delete({ name: accessCookie.name, path: accessCookie.options.path });
  refresh();
}

export async function startMission(missionId: string) {
  return asPlayer((s, now) => service.startMission(s, missionId, now));
}

export async function saveResponse(missionId: string, input: ResponseInput, intent: "save" | "complete") {
  return asPlayer((s, now) => service.saveResponse(s, missionId, input, intent, now));
}

export async function skipMission(missionId: string) {
  return asPlayer((s, now) => service.skipMission(s, missionId, now));
}

export async function reopenMission(missionId: string) {
  return asPlayer((s, now) => service.reopenMission(s, missionId, now));
}

export async function saveCheckin(missionId: string, input: CheckinInput) {
  return asPlayer((s, now) => service.saveCheckin(s, missionId, input, now));
}

export async function updateSharing(patch: { shareResponses?: boolean; shareEmotions?: boolean }) {
  return asPlayer((s) => service.updateSharing(s, patch));
}

export async function deleteMedia(mediaId: string) {
  return asPlayer((s) => service.deleteMedia(s, mediaId));
}

export async function issueAccessCode(participantId: string) {
  return asPlayer((s) => service.issueAccessCode(s, participantId));
}

export async function revokeAccess(participantId: string) {
  return asPlayer((s, now) => service.revokeAccess(s, participantId, now));
}

import "server-only";
import { randomUUID } from "node:crypto";
import { generateAccessCode, hashAccessCode } from "./access-code";
import { getMission, MISSIONS } from "./missions";
import { computeJourney, GAME_SCHEDULE, isDone, isPlayable, type ProgressStatus } from "./schedule";
import type { PlayerSession } from "./session";
import { getGameStore } from "./store";
import type {
  EmotionCheckinRecord,
  MediaRecord,
  MediaType,
  MissionProgressRecord,
  ParticipantRecord,
  ResponseContent,
  ResponseType,
} from "./types";
import { cleanCheckin, cleanResponse, hasContent, type CheckinInput, type ResponseInput } from "./validation";
import {
  roleLabel,
  type CheckinView,
  type JourneyView,
  type MediaView,
  type ProgressView,
} from "./view";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

const GAME_PATH = "/a-little-game-for-two";

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

/* ------------------------------------------------------------------ view */

function mediaView(m: MediaRecord): MediaView {
  return {
    id: m.id,
    missionId: m.mission_id,
    type: m.media_type,
    url: `${GAME_PATH}/media/${m.id}`,
    createdAt: m.created_at,
  };
}

function progressView(p: MissionProgressRecord, media: MediaRecord[]): ProgressView {
  const ids = new Set(p.response_content.mediaIds ?? []);
  return {
    missionId: p.mission_id,
    status: p.status,
    responseTypes: p.response_type,
    content: p.response_content,
    startedAt: p.started_at,
    completedAt: p.completed_at,
    updatedAt: p.updated_at,
    media: media.filter((m) => m.mission_id === p.mission_id && ids.has(m.id)).map(mediaView),
  };
}

function checkinView(c: EmotionCheckinRecord): CheckinView {
  return {
    missionId: c.mission_id,
    day: getMission(c.mission_id)?.day ?? 0,
    recordedAt: c.recorded_at,
    updatedAt: c.updated_at,
    moodLabels: c.mood_labels,
    moodScore: c.mood_score,
    energyScore: c.energy_score,
    note: c.optional_note,
  };
}

const statusMap = (rows: MissionProgressRecord[]) =>
  Object.fromEntries(rows.map((r) => [r.mission_id, r.status])) as Record<string, ProgressStatus>;

export async function buildJourneyView({ game, participant: me }: PlayerSession, now: Date): Promise<JourneyView> {
  const store = await getGameStore();
  const everyone = await store.listParticipants(game.id);
  const partner = everyone.find((p) => p.id !== me.id) ?? null;

  // My data, always. The other player's content only when they share it.
  const ids = [me.id, ...(partner ? [partner.id] : [])];
  const [progress, checkins, media] = await Promise.all([
    store.listProgress(ids),
    store.listCheckins(ids),
    store.listMedia(ids),
  ]);
  const mine = progress.filter((p) => p.participant_id === me.id);
  const theirs = partner ? progress.filter((p) => p.participant_id === partner.id) : [];
  const myMedia = media.filter((m) => m.participant_id === me.id);
  const theirMedia = partner ? media.filter((m) => m.participant_id === partner.id) : [];

  const partnerSharesAnswers = !!partner && partner.share_responses && !partner.revoked_at;
  const partnerSharesEmotions = !!partner && partner.share_emotions && !partner.revoked_at;

  return {
    game: {
      title: game.title,
      startDate: game.start_date,
      endDate: game.end_date,
      timezone: game.timezone,
    },
    snapshot: computeJourney(now, statusMap(mine)),
    me: {
      id: me.id,
      name: me.display_name,
      role: me.role,
      label: roleLabel(me.role),
      permission: me.permission,
      shareResponses: me.share_responses,
      shareEmotions: me.share_emotions,
    },
    partner: partner
      ? {
          id: partner.id,
          name: partner.display_name,
          role: partner.role,
          label: roleLabel(partner.role),
          shareResponses: partner.share_responses,
          shareEmotions: partner.share_emotions,
          active: !partner.revoked_at,
          statuses: statusMap(theirs),
          completed: theirs.filter((p) => p.status === "completed").length,
        }
      : null,
    myProgress: Object.fromEntries(mine.map((p) => [p.mission_id, progressView(p, myMedia)])),
    partnerProgress: partnerSharesAnswers
      ? Object.fromEntries(
          theirs.filter((p) => isDone(p.status)).map((p) => [p.mission_id, progressView(p, theirMedia)]),
        )
      : null,
    myCheckins: checkins.filter((c) => c.participant_id === me.id).map(checkinView),
    partnerCheckins: partnerSharesEmotions
      ? checkins.filter((c) => c.participant_id === partner!.id).map(checkinView)
      : null,
    jointView: me.share_emotions && partnerSharesEmotions,
    management:
      me.permission === "owner"
        ? everyone
            .sort((a, b) => a.role.localeCompare(b.role))
            .map((p) => ({
              id: p.id,
              name: p.display_name,
              role: p.role,
              label: roleLabel(p.role),
              revoked: !!p.revoked_at || !p.access_code_hash,
              isSelf: p.id === me.id,
            }))
        : null,
  };
}

/* ------------------------------------------------------------- missions */

function playableMission(missionId: string, now: Date) {
  const mission = getMission(missionId);
  if (!mission) return { mission: null, error: "Không tìm thấy nhiệm vụ này." };
  if (!isPlayable(mission.day, now)) {
    return { mission: null, error: "Nhiệm vụ này chưa mở. Hẹn bạn lúc 22:00 nhé." };
  }
  return { mission, error: null };
}

function responseTypes(content: ResponseContent, media: MediaRecord[]): ResponseType[] {
  const types = new Set<ResponseType>();
  if (content.text) types.add("text");
  if (content.emoji?.length) types.add("emoji");
  if (content.choices?.length || content.color) types.add("choice");
  if (content.music) types.add("music");
  for (const m of media) types.add(m.media_type === "audio" ? "voice" : "image");
  return [...types];
}

export async function startMission({ participant }: PlayerSession, missionId: string, now: Date): Promise<ActionResult> {
  const { mission, error } = playableMission(missionId, now);
  if (!mission) return fail(error!);
  const store = await getGameStore();
  const existing = await store.getProgress(participant.id, mission.id);
  if (existing && existing.status !== "pending") return { ok: true };
  await store.upsertProgress({
    participant_id: participant.id,
    mission_id: mission.id,
    status: "in_progress",
    response_type: [],
    response_content: {},
    started_at: now.toISOString(),
    completed_at: null,
  });
  return { ok: true };
}

export async function saveResponse(
  { participant }: PlayerSession,
  missionId: string,
  input: ResponseInput,
  intent: "save" | "complete",
  now: Date,
): Promise<ActionResult> {
  const { mission, error } = playableMission(missionId, now);
  if (!mission) return fail(error!);

  const cleaned = cleanResponse(mission, input);
  if (!cleaned.ok) return cleaned;
  const content = cleaned.value;

  const store = await getGameStore();
  const myMedia = (await store.listMedia([participant.id])).filter((m) => m.mission_id === mission.id);
  const attached = (content.mediaIds ?? []).map((id) => myMedia.find((m) => m.id === id));
  if (attached.some((m) => !m)) return fail("Một tệp đính kèm không còn tồn tại. Bạn thử tải lại trang nhé.");

  if (intent === "complete" && !hasContent(content)) {
    return fail("Chọn một cách trả lời bất kỳ (một màu, một biểu tượng, vài chữ…) hoặc bấm “Bỏ qua”.");
  }

  const existing = await store.getProgress(participant.id, mission.id);
  const alreadyCompleted = existing?.status === "completed";
  const status: ProgressStatus =
    intent === "complete" || alreadyCompleted ? "completed" : "in_progress";

  await store.upsertProgress({
    participant_id: participant.id,
    mission_id: mission.id,
    status,
    response_type: responseTypes(content, attached as MediaRecord[]),
    response_content: content,
    started_at: existing?.started_at ?? now.toISOString(),
    // Completing again keeps the first completion time: one completion per mission.
    completed_at: status === "completed" ? (existing?.completed_at ?? now.toISOString()) : null,
  });
  return { ok: true };
}

export async function skipMission({ participant }: PlayerSession, missionId: string, now: Date): Promise<ActionResult> {
  const { mission, error } = playableMission(missionId, now);
  if (!mission) return fail(error!);
  const store = await getGameStore();
  const existing = await store.getProgress(participant.id, mission.id);
  if (existing?.status === "completed") return fail("Nhiệm vụ này đã hoàn thành rồi.");
  await store.upsertProgress({
    participant_id: participant.id,
    mission_id: mission.id,
    status: "skipped",
    response_type: existing?.response_type ?? [],
    response_content: existing?.response_content ?? {},
    started_at: existing?.started_at ?? null,
    completed_at: null,
  });
  return { ok: true };
}

/** Brings a skipped mission back so it can be answered after all. */
export async function reopenMission({ participant }: PlayerSession, missionId: string, now: Date): Promise<ActionResult> {
  const { mission, error } = playableMission(missionId, now);
  if (!mission) return fail(error!);
  const store = await getGameStore();
  const existing = await store.getProgress(participant.id, mission.id);
  if (existing?.status !== "skipped") return { ok: true };
  await store.upsertProgress({ ...existing, status: "in_progress", completed_at: null });
  return { ok: true };
}

/* -------------------------------------------------------------- check-in */

export async function saveCheckin(
  { participant }: PlayerSession,
  missionId: string,
  input: CheckinInput,
  now: Date,
): Promise<ActionResult> {
  const { mission, error } = playableMission(missionId, now);
  if (!mission) return fail(error!);
  const cleaned = cleanCheckin(input);
  if (!cleaned.ok) return cleaned;
  const store = await getGameStore();
  await store.upsertCheckin({
    participant_id: participant.id,
    mission_id: mission.id,
    ...cleaned.value,
    recorded_at: now.toISOString(),
  });
  return { ok: true };
}

/* --------------------------------------------------------------- sharing */

export async function updateSharing(
  { participant }: PlayerSession,
  patch: { shareResponses?: boolean; shareEmotions?: boolean },
): Promise<ActionResult> {
  const store = await getGameStore();
  await store.updateParticipant(participant.id, {
    ...(typeof patch.shareResponses === "boolean" && { share_responses: patch.shareResponses }),
    ...(typeof patch.shareEmotions === "boolean" && { share_emotions: patch.shareEmotions }),
  });
  return { ok: true };
}

/* ----------------------------------------------------------------- media */

export const MEDIA_LIMITS = { image: 8 * 1024 * 1024, audio: 10 * 1024 * 1024 } as const;

/** Detects the real file type from its first bytes; the browser's claim is not trusted. */
export function sniffMedia(bytes: Uint8Array): { type: MediaType; mime: string; ext: string } | null {
  const b = bytes;
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image", mime: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return { type: "image", mime: "image/png", ext: "png" };
  if (ascii(0, 4) === "GIF8") return { type: "image", mime: "image/gif", ext: "gif" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { type: "image", mime: "image/webp", ext: "webp" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") return { type: "audio", mime: "audio/wav", ext: "wav" };
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { type: "audio", mime: "audio/webm", ext: "webm" };
  if (ascii(0, 4) === "OggS") return { type: "audio", mime: "audio/ogg", ext: "ogg" };
  if (ascii(4, 8) === "ftyp") return { type: "audio", mime: "audio/mp4", ext: "m4a" };
  if (ascii(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0)) {
    return { type: "audio", mime: "audio/mpeg", ext: "mp3" };
  }
  if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) return { type: "audio", mime: "audio/aac", ext: "aac" };
  return null;
}

export async function uploadMedia(
  { game, participant }: PlayerSession,
  missionId: string,
  file: File,
  now: Date,
): Promise<ActionResult<MediaView>> {
  const { mission, error } = playableMission(missionId, now);
  if (!mission) return fail(error!);
  if (file.size === 0) return fail("Tệp trống.");
  if (file.size > MEDIA_LIMITS.audio) return fail("Tệp lớn hơn 10 MB. Bạn thử một tệp nhỏ hơn nhé.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffMedia(bytes);
  if (!kind) return fail("Chỉ nhận ảnh (JPG, PNG, WebP, GIF) hoặc âm thanh (WebM, M4A, MP3, OGG, WAV).");
  if (kind.type === "image" && bytes.length > MEDIA_LIMITS.image) return fail("Ảnh lớn hơn 8 MB. Bạn thử một ảnh nhỏ hơn nhé.");

  const store = await getGameStore();
  const existing = (await store.listMedia([participant.id])).filter((m) => m.mission_id === mission.id);
  if (existing.length >= 6) return fail("Mỗi nhiệm vụ giữ tối đa 6 tệp.");

  const id = randomUUID();
  const record = await store.saveMedia(
    {
      id,
      participant_id: participant.id,
      mission_id: mission.id,
      storage_path: `${game.id}/${participant.id}/${mission.id}/${id}.${kind.ext}`,
      media_type: kind.type,
      mime_type: kind.mime,
      size_bytes: bytes.length,
    },
    bytes,
  );
  return { ok: true, data: mediaView(record) };
}

export async function deleteMedia({ participant }: PlayerSession, mediaId: string): Promise<ActionResult> {
  const store = await getGameStore();
  const record = await store.getMedia(mediaId);
  if (!record || record.participant_id !== participant.id) return fail("Không tìm thấy tệp này.");
  const progress = await store.getProgress(participant.id, record.mission_id);
  if (progress?.response_content.mediaIds?.includes(mediaId)) {
    const content = {
      ...progress.response_content,
      mediaIds: progress.response_content.mediaIds.filter((id) => id !== mediaId),
    };
    const remaining = (await store.listMedia([participant.id])).filter(
      (m) => m.mission_id === record.mission_id && m.id !== mediaId && content.mediaIds.includes(m.id),
    );
    await store.upsertProgress({ ...progress, response_content: content, response_type: responseTypes(content, remaining) });
  }
  await store.deleteMedia(record);
  return { ok: true };
}

/** A player can open their own files, and the other player's when they share answers. */
export async function readableMedia({ participant }: PlayerSession, mediaId: string) {
  const store = await getGameStore();
  const record = await store.getMedia(mediaId);
  if (!record) return null;
  if (record.participant_id !== participant.id) {
    const owner = await store.getParticipant(record.participant_id);
    if (!owner || owner.game_id !== participant.game_id || !owner.share_responses) return null;
    // Only files that belong to a finished answer are shared
    const progress = await store.getProgress(owner.id, record.mission_id);
    if (!progress || !isDone(progress.status) || !progress.response_content.mediaIds?.includes(record.id)) {
      return null;
    }
  }
  return { record, bytes: await store.readMedia(record) };
}

/* ------------------------------------------------------------ management */

async function ownedParticipant(session: PlayerSession, participantId: string): Promise<ParticipantRecord | null> {
  if (session.participant.permission !== "owner") return null;
  const store = await getGameStore();
  const target = await store.getParticipant(participantId);
  return target && target.game_id === session.game.id ? target : null;
}

/** Issues a new invitation code (the old one stops working). Owner only. */
export async function issueAccessCode(session: PlayerSession, participantId: string): Promise<ActionResult<{ code: string }>> {
  const target = await ownedParticipant(session, participantId);
  if (!target) return fail("Bạn không có quyền quản lý lời mời này.");
  const code = generateAccessCode();
  const store = await getGameStore();
  await store.updateParticipant(target.id, { access_code_hash: hashAccessCode(code), revoked_at: null });
  return { ok: true, data: { code } };
}

/** Revokes a player's access: their code and cookie stop working. Owner only, never self. */
export async function revokeAccess(session: PlayerSession, participantId: string, now: Date): Promise<ActionResult> {
  const target = await ownedParticipant(session, participantId);
  if (!target) return fail("Bạn không có quyền quản lý lời mời này.");
  if (target.id === session.participant.id) return fail("Bạn không thể tự thu hồi quyền của mình.");
  const store = await getGameStore();
  await store.updateParticipant(target.id, { access_code_hash: null, revoked_at: now.toISOString() });
  return { ok: true };
}

export { MISSIONS, GAME_SCHEDULE };

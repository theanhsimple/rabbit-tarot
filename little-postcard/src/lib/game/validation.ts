/**
 * Input validation for answers and check-ins (pure; shared by the server
 * actions and the tests). Everything a player sends goes through here.
 */
import type { Mission } from "./missions.ts";
import { MAX_MOOD_LABELS, MOOD_LABELS } from "./emotions.ts";

export const LIMITS = {
  text: 2000,
  quickText: 280,
  note: 280,
  musicTitle: 200,
  url: 500,
  emoji: 6,
  displayName: 40,
} as const;

export interface ResponseInput {
  text?: unknown;
  emoji?: unknown;
  choices?: unknown;
  color?: unknown;
  musicTitle?: unknown;
  musicUrl?: unknown;
  mediaIds?: unknown;
}

export interface CleanResponse {
  text?: string;
  emoji?: string[];
  choices?: string[];
  color?: string;
  music?: { title?: string; url?: string };
  mediaIds?: string[];
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const arr = (v: unknown) => (Array.isArray(v) ? v : []);
const EMOJI = /\p{Extended_Pictographic}/u;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function cleanResponse(mission: Mission, input: ResponseInput): Result<CleanResponse> {
  const out: CleanResponse = {};

  const text = str(input.text);
  if (text.length > LIMITS.text) {
    return { ok: false, error: `Câu trả lời dài hơn ${LIMITS.text} ký tự. Bạn thử rút gọn một chút nhé.` };
  }
  if (text) out.text = text;

  const emoji = arr(input.emoji).map(str).filter(Boolean);
  if (emoji.length > LIMITS.emoji) return { ok: false, error: `Chọn tối đa ${LIMITS.emoji} biểu tượng.` };
  if (emoji.some((e) => e.length > 16 || !EMOJI.test(e))) {
    return { ok: false, error: "Có một biểu tượng cảm xúc không hợp lệ." };
  }
  if (emoji.length) out.emoji = [...new Set(emoji)];

  const choices = [...new Set(arr(input.choices).map(str).filter(Boolean))];
  if (choices.length) {
    const allowed = new Set(mission.choices?.map((c) => c.id) ?? []);
    if (!choices.every((c) => allowed.has(c))) {
      return { ok: false, error: "Lựa chọn không có trong nhiệm vụ này." };
    }
    if (choices.length > (mission.maxChoices ?? 1)) {
      return { ok: false, error: `Chọn tối đa ${mission.maxChoices ?? 1} đáp án.` };
    }
    out.choices = choices;
  }

  const color = str(input.color);
  if (color) {
    if (!mission.allowCustomColor) return { ok: false, error: "Nhiệm vụ này không có lựa chọn màu." };
    if (!/^#[0-9a-f]{6}$/i.test(color)) return { ok: false, error: "Mã màu không hợp lệ." };
    out.color = color.toUpperCase();
  }

  const title = str(input.musicTitle);
  const url = str(input.musicUrl);
  if (title.length > LIMITS.musicTitle) return { ok: false, error: "Tên bài hát hơi dài." };
  if (url) {
    if (url.length > LIMITS.url) return { ok: false, error: "Đường dẫn bài hát quá dài." };
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return { ok: false, error: "Đường dẫn bài hát chưa đúng. Hãy dán một liên kết bắt đầu bằng https://" };
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { ok: false, error: "Chỉ nhận đường dẫn http hoặc https." };
    }
  }
  if (title || url) out.music = { ...(title && { title }), ...(url && { url }) };

  const mediaIds = [...new Set(arr(input.mediaIds).map(str).filter(Boolean))];
  if (mediaIds.length > 6) return { ok: false, error: "Mỗi nhiệm vụ giữ tối đa 6 tệp." };
  if (mediaIds.some((id) => !UUID.test(id))) return { ok: false, error: "Tệp đính kèm không hợp lệ." };
  if (mediaIds.length) out.mediaIds = mediaIds;

  return { ok: true, value: out };
}

export function hasContent(r: CleanResponse): boolean {
  return Boolean(
    r.text || r.emoji?.length || r.choices?.length || r.color || r.music || r.mediaIds?.length,
  );
}

export interface CheckinInput {
  moodLabels?: unknown;
  moodScore?: unknown;
  energyScore?: unknown;
  note?: unknown;
}

export interface CleanCheckin {
  mood_labels: string[];
  mood_score: number;
  energy_score: number;
  optional_note: string | null;
}

const score = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};

export function cleanCheckin(input: CheckinInput): Result<CleanCheckin> {
  const allowed = new Set<string>(MOOD_LABELS.map((m) => m.id));
  const labels = [...new Set(arr(input.moodLabels).map(str).filter(Boolean))];
  if (labels.length === 0) return { ok: false, error: "Chọn ít nhất một cảm xúc." };
  if (labels.length > MAX_MOOD_LABELS) return { ok: false, error: `Chọn tối đa ${MAX_MOOD_LABELS} cảm xúc.` };
  if (!labels.every((l) => allowed.has(l))) return { ok: false, error: "Cảm xúc không hợp lệ." };

  const mood = score(input.moodScore);
  if (mood === null) return { ok: false, error: "Chọn mức cảm xúc từ 1 đến 5." };
  const energy = score(input.energyScore);
  if (energy === null) return { ok: false, error: "Chọn mức năng lượng từ 1 đến 5." };

  const note = str(input.note);
  if (note.length > LIMITS.note) return { ok: false, error: `Ghi chú tối đa ${LIMITS.note} ký tự.` };

  return {
    ok: true,
    value: { mood_labels: labels, mood_score: mood, energy_score: energy, optional_note: note || null },
  };
}

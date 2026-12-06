"use client";

import { useRef, useState } from "react";
import {
  Check,
  ImagePlus,
  ListChecks,
  Mic,
  Music,
  Smile,
  Trash2,
  Type,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import type { Mission, ResponseMode } from "@/lib/game/missions";
import type { ResponseContent } from "@/lib/game/types";
import { LIMITS } from "@/lib/game/validation";
import type { MediaView } from "@/lib/game/view";
import { deleteMedia, saveResponse, skipMission } from "@/app/a-little-game-for-two/actions";
import { useAction } from "./journey-context";
import { VoiceRecorder } from "./voice-recorder";

export const MODE_META: Record<ResponseMode, { label: string; icon: LucideIcon }> = {
  text: { label: "Viết", icon: Type },
  voice: { label: "Ghi âm", icon: Mic },
  image: { label: "Hình ảnh", icon: ImagePlus },
  music: { label: "Âm nhạc", icon: Music },
  emoji: { label: "Emoji", icon: Smile },
  choice: { label: "Lựa chọn", icon: ListChecks },
};

export const EMOJI_SET = ["😊", "🥰", "😌", "🌿", "☕️", "✨", "🌙", "🌧️", "💛", "🙏", "🫶", "😴", "😢", "😅", "🤍", "🎵", "🌸", "🔥"];

export function modesFor(mission: Mission): ResponseMode[] {
  const all: ResponseMode[] = ["text", "voice", "image", "music", "emoji"];
  if (mission.choices) all.push("choice");
  return [...mission.suggested, ...all.filter((m) => !mission.suggested.includes(m))];
}

interface Draft {
  text: string;
  emoji: string[];
  choices: string[];
  color: string;
  musicTitle: string;
  musicUrl: string;
  media: MediaView[];
}

function draftFrom(content: ResponseContent | undefined, media: MediaView[]): Draft {
  return {
    text: content?.text ?? "",
    emoji: content?.emoji ?? [],
    choices: content?.choices ?? [],
    color: content?.color ?? "",
    musicTitle: content?.music?.title ?? "",
    musicUrl: content?.music?.url ?? "",
    media,
  };
}

const toInput = (d: Draft) => ({
  text: d.text,
  emoji: d.emoji,
  choices: d.choices,
  color: d.color,
  musicTitle: d.musicTitle,
  musicUrl: d.musicUrl,
  mediaIds: d.media.map((m) => m.id),
});

export function ResponseComposer({
  mission,
  content,
  media,
  completed,
  onCompleted,
  onLater,
  onCancelEdit,
}: {
  mission: Mission;
  content?: ResponseContent;
  media: MediaView[];
  completed: boolean;
  onCompleted: () => void;
  onLater: () => void;
  onCancelEdit?: () => void;
}) {
  const modes = modesFor(mission);
  const [mode, setMode] = useState<ResponseMode>(mission.suggested[0]);
  const [draft, setDraft] = useState<Draft>(() => draftFrom(content, media));
  const [savedNote, setSavedNote] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const save = useAction();
  const fileInput = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<Draft>) => {
    setSavedNote(null);
    setDraft((d) => ({ ...d, ...patch }));
  };

  const filled: Record<ResponseMode, boolean> = {
    text: !!draft.text.trim(),
    voice: draft.media.some((m) => m.type === "audio"),
    image: draft.media.some((m) => m.type === "image"),
    music: !!(draft.musicTitle.trim() || draft.musicUrl.trim()),
    emoji: draft.emoji.length > 0,
    choice: draft.choices.length > 0 || !!draft.color,
  };

  async function upload(file: File) {
    save.setError(null);
    setUploading(true);
    try {
      const body = new FormData();
      body.set("missionId", mission.id);
      body.set("file", file);
      const res = await fetch("/a-little-game-for-two/media", { method: "POST", body });
      const json = (await res.json().catch(() => null)) as
        | { ok: true; data: MediaView }
        | { ok: false; error: string }
        | null;
      if (!json || !json.ok) {
        save.setError(json && !json.ok ? json.error : "Tải tệp lên chưa được. Bạn thử lại nhé.");
        return;
      }
      const next = { ...draft, media: [...draft.media, json.data] };
      setDraft(next);
      // Keep the file attached to the answer right away (as a draft).
      save.run(() => saveResponse(mission.id, toInput(next), "save"), () => setSavedNote("Đã lưu tệp vào câu trả lời."));
    } catch {
      save.setError("Không kết nối được. Bạn kiểm tra mạng rồi thử lại nhé.");
    } finally {
      setUploading(false);
    }
  }

  function removeMedia(id: string) {
    save.run(() => deleteMedia(id), () => update({ media: draft.media.filter((m) => m.id !== id) }));
  }

  const busy = save.pending || uploading;

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="Cách trả lời" className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {modes.map((m) => {
          const meta = MODE_META[m];
          const Icon = meta.icon;
          return (
            <button
              key={m}
              type="button"
              role="tab"
              id={`tab-${mission.id}-${m}`}
              aria-selected={mode === m}
              aria-controls={`panel-${mission.id}`}
              onClick={() => setMode(m)}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition-colors duration-300",
                mode === m
                  ? "border-foreground bg-foreground text-surface"
                  : "border-border bg-surface text-foreground hover:border-foreground/40",
              )}
            >
              <Icon aria-hidden className="size-4" strokeWidth={1.5} />
              {meta.label}
              {filled[m] ? <Check aria-label="đã có" className="size-3.5" /> : null}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`panel-${mission.id}`} aria-labelledby={`tab-${mission.id}-${mode}`} className="min-h-28">
        {mode === "text" ? (
          <label className="flex flex-col gap-2">
            <span className="text-sm text-muted">Viết vài dòng, ngắn thôi cũng được.</span>
            <textarea
              value={draft.text}
              onChange={(e) => update({ text: e.target.value })}
              maxLength={LIMITS.text}
              rows={4}
              className="w-full resize-y rounded-xl border border-border bg-surface px-4 py-3 text-base leading-relaxed outline-none transition-colors focus:border-foreground/50"
              placeholder="Điều mình muốn kể…"
            />
            <span className="self-end text-xs text-muted tabular-nums">
              {draft.text.length}/{LIMITS.text}
            </span>
          </label>
        ) : null}

        {mode === "voice" ? <VoiceRecorder onFile={upload} busy={busy} /> : null}

        {mode === "image" ? (
          <div className="flex flex-col gap-2">
            <Button type="button" variant="outline" className="w-fit" disabled={busy} onClick={() => fileInput.current?.click()}>
              <ImagePlus aria-hidden /> {uploading ? "Đang tải lên…" : "Chọn ảnh"}
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) upload(file);
                e.target.value = "";
              }}
            />
            <p className="text-xs text-muted">JPG, PNG, WebP hoặc GIF, tối đa 8 MB. Ảnh chỉ hai bạn xem được.</p>
          </div>
        ) : null}

        {mode === "music" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm text-muted">Tên bài hát</span>
              <input
                value={draft.musicTitle}
                onChange={(e) => update({ musicTitle: e.target.value })}
                maxLength={LIMITS.musicTitle}
                className="h-11 rounded-xl border border-border bg-surface px-4 text-base outline-none focus:border-foreground/50"
                placeholder="Bài hát – Ca sĩ"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm text-muted">Đường dẫn (không bắt buộc)</span>
              <input
                value={draft.musicUrl}
                onChange={(e) => update({ musicUrl: e.target.value })}
                maxLength={LIMITS.url}
                inputMode="url"
                type="url"
                className="h-11 rounded-xl border border-border bg-surface px-4 text-base outline-none focus:border-foreground/50"
                placeholder="https://"
              />
            </label>
          </div>
        ) : null}

        {mode === "emoji" ? (
          <EmojiPicker value={draft.emoji} onChange={(emoji) => update({ emoji })} />
        ) : null}

        {mode === "choice" && mission.choices ? (
          <ChoicePicker
            mission={mission}
            value={draft.choices}
            color={draft.color}
            onChange={(choices, color) => update({ choices, color })}
          />
        ) : null}
      </div>

      {draft.media.length ? (
        <ul className="flex flex-wrap gap-2" aria-label="Tệp đã đính kèm">
          {draft.media.map((m) => (
            <li key={m.id} className="flex items-center gap-2 rounded-lg bg-game-ivory p-1.5 pr-2 text-xs">
              {m.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" className="size-10 rounded-md object-cover" />
              ) : (
                <audio controls preload="metadata" src={m.url} className="h-9 w-52" />
              )}
              <button
                type="button"
                onClick={() => removeMedia(m.id)}
                disabled={busy}
                className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-foreground"
                aria-label={m.type === "image" ? "Xoá ảnh" : "Xoá ghi âm"}
              >
                <Trash2 aria-hidden className="size-4" strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <p aria-live="polite" className="min-h-5 text-sm">
        {save.error ? <span className="text-destructive">{save.error}</span> : savedNote ? <span className="text-muted">{savedNote}</span> : null}
      </p>

      <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:flex-wrap sm:items-center">
        <Button
          type="button"
          size="lg"
          disabled={busy}
          onClick={() =>
            save.run(() => saveResponse(mission.id, toInput(draft), "complete"), () => onCompleted())
          }
        >
          {completed ? "Lưu thay đổi" : "Hoàn thành nhiệm vụ"}
        </Button>
        {!completed ? (
          <Button
            type="button"
            size="lg"
            variant="outline"
            disabled={busy}
            onClick={() =>
              save.run(() => saveResponse(mission.id, toInput(draft), "save"), () => setSavedNote("Đã lưu. Bạn có thể quay lại bất cứ lúc nào."))
            }
          >
            Lưu câu trả lời
          </Button>
        ) : null}
        {onCancelEdit ? (
          <Button type="button" size="lg" variant="ghost" disabled={busy} onClick={onCancelEdit}>
            Huỷ
          </Button>
        ) : (
          <Button type="button" size="lg" variant="ghost" disabled={busy} onClick={onLater}>
            Để sau
          </Button>
        )}
        {!completed ? (
          confirmSkip ? (
            <span className="flex items-center gap-2 text-sm sm:ml-auto">
              Bỏ qua nhiệm vụ này?
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => save.run(() => skipMission(mission.id))}>
                Bỏ qua
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmSkip(false)}>
                Không
              </Button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmSkip(true)}
              className="min-h-11 text-sm text-muted underline-offset-4 hover:text-foreground hover:underline sm:ml-auto"
            >
              Bỏ qua nhiệm vụ
            </button>
          )
        ) : null}
      </div>
    </div>
  );
}

export function EmojiPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted">Chọn tối đa {LIMITS.emoji} biểu tượng.</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Biểu tượng cảm xúc">
        {EMOJI_SET.map((e) => {
          const on = value.includes(e);
          return (
            <button
              key={e}
              type="button"
              aria-pressed={on}
              onClick={() =>
                onChange(on ? value.filter((v) => v !== e) : value.length < LIMITS.emoji ? [...value, e] : value)
              }
              className={cn(
                "flex size-11 items-center justify-center rounded-xl text-xl transition-[background-color,transform] duration-200",
                on ? "scale-105 bg-game-peach ring-1 ring-game-warm" : "bg-surface hover:bg-game-ivory",
              )}
            >
              {e}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ChoicePicker({
  mission,
  value,
  color,
  onChange,
}: {
  mission: Mission;
  value: string[];
  color: string;
  onChange: (choices: string[], color: string) => void;
}) {
  const max = mission.maxChoices ?? 1;
  const single = max === 1;
  const toggle = (id: string) => {
    if (single) return onChange(value[0] === id ? [] : [id], "");
    onChange(value.includes(id) ? value.filter((v) => v !== id) : value.length < max ? [...value, id] : value, color);
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">{single ? "Chọn một." : "Chọn một hoặc nhiều."}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Lựa chọn">
        {mission.choices!.map((c) => {
          const on = value.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(c.id)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition-colors duration-300",
                on ? "border-foreground bg-game-ivory" : "border-border bg-surface hover:border-foreground/40",
              )}
            >
              {c.color ? <span aria-hidden className="size-5 rounded-full ring-1 ring-black/5" style={{ background: c.color }} /> : null}
              {c.label}
              {on ? <Check aria-hidden className="size-3.5" /> : null}
            </button>
          );
        })}
      </div>
      {mission.allowCustomColor ? (
        <label className="flex w-fit items-center gap-3 text-sm text-muted">
          Hoặc một màu khác:
          <input
            type="color"
            value={color || "#DDAE91"}
            onChange={(e) => onChange([], e.target.value)}
            className="h-11 w-14 cursor-pointer rounded-lg border border-border bg-surface p-1"
          />
          {color ? <span className="text-foreground">{color.toUpperCase()}</span> : null}
        </label>
      ) : null}
    </div>
  );
}

"use client";

import { useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { ENERGY_SCORES, MAX_MOOD_LABELS, MOOD_LABELS, MOOD_SCORES, moodLabel, moodScoreLabel, energyScoreLabel } from "@/lib/game/emotions";
import { formatDateTime } from "@/lib/game/labels";
import { LIMITS } from "@/lib/game/validation";
import type { CheckinView } from "@/lib/game/view";
import { saveCheckin } from "@/app/a-little-game-for-two/actions";
import { useAction } from "./journey-context";

/** "How are you feeling today?" — independent per player, editable, never inferred. */
export function EmotionCheckin({ missionId, existing }: { missionId: string; existing?: CheckinView }) {
  const [editing, setEditing] = useState(!existing);
  const [labels, setLabels] = useState<string[]>(existing?.moodLabels ?? []);
  const [mood, setMood] = useState<number | null>(existing?.moodScore ?? null);
  const [energy, setEnergy] = useState<number | null>(existing?.energyScore ?? null);
  const [note, setNote] = useState(existing?.note ?? "");
  const action = useAction();

  const toggle = (id: string) =>
    setLabels((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length < MAX_MOOD_LABELS ? [...l, id] : l));

  return (
    <section aria-labelledby={`checkin-${missionId}`} className="rounded-2xl bg-game-ivory p-5 md:p-6">
      <p className="eyebrow text-muted">Emotion Check-in</p>
      <h3 id={`checkin-${missionId}`} className="mt-2 font-display text-display-sm font-medium">
        How are you feeling today?
      </h3>

      {!editing && existing ? (
        <div className="mt-4 flex flex-col gap-3">
          <p className="flex flex-wrap gap-2">
            {existing.moodLabels.map((l) => (
              <span key={l} className="rounded-full bg-surface px-3 py-1.5 text-sm">{moodLabel(l)}</span>
            ))}
          </p>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted">Cảm xúc</dt>
              <dd>{existing.moodScore} · {moodScoreLabel(existing.moodScore)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Năng lượng</dt>
              <dd>{existing.energyScore} · {energyScoreLabel(existing.energyScore)}</dd>
            </div>
          </dl>
          {existing.note ? <p className="text-sm italic text-muted">“{existing.note}”</p> : null}
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted">Ghi lúc {formatDateTime(existing.recordedAt)}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
              Chỉnh sửa
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="mt-4 flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            action.run(
              () => saveCheckin(missionId, { moodLabels: labels, moodScore: mood, energyScore: energy, note }),
              () => setEditing(false),
            );
          }}
        >
          <fieldset>
            <legend className="text-sm font-medium">Cảm xúc của bạn <span className="font-normal text-muted">(tối đa {MAX_MOOD_LABELS})</span></legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {MOOD_LABELS.map((m) => {
                const on = labels.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(m.id)}
                    disabled={!on && labels.length >= MAX_MOOD_LABELS}
                    className={cn(
                      "min-h-11 rounded-full border px-4 text-sm transition-colors duration-300 disabled:opacity-40",
                      on ? "border-foreground bg-surface" : "border-transparent bg-surface/70 hover:border-foreground/30",
                    )}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <ScaleField legend="Mood Score" options={MOOD_SCORES} value={mood} onChange={setMood} name={`mood-${missionId}`} />
          <ScaleField legend="Energy Score" options={ENERGY_SCORES} value={energy} onChange={setEnergy} name={`energy-${missionId}`} />

          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">
              Điều gì đang ở trong tâm trí bạn hôm nay? <span className="font-normal text-muted">(không bắt buộc)</span>
            </span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={LIMITS.note}
              className="h-11 rounded-xl border border-border bg-surface px-4 text-base outline-none focus:border-foreground/50"
            />
          </label>

          <p aria-live="polite" className="min-h-5 text-sm text-destructive">{action.error}</p>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={action.pending || !labels.length || !mood || !energy}>
              {existing ? "Lưu check-in" : "Ghi lại cảm xúc"}
            </Button>
            {existing ? (
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Huỷ
              </Button>
            ) : null}
          </div>
          <p className="-mt-3 text-xs text-muted">
            Đây là ghi chép cho chính bạn, không phải bài đánh giá. Người còn lại chỉ thấy khi bạn cho phép.
          </p>
        </form>
      )}
    </section>
  );
}

function ScaleField({
  legend,
  options,
  value,
  onChange,
  name,
}: {
  legend: string;
  options: readonly { value: number; label: string }[];
  value: number | null;
  onChange: (v: number) => void;
  name: string;
}) {
  const current = options.find((o) => o.value === value);
  return (
    <fieldset>
      <legend className="text-sm font-medium">
        {legend} <span className="font-normal text-muted">{current ? `· ${current.label}` : "(1–5)"}</span>
      </legend>
      <div className="mt-3 grid grid-cols-5 gap-1.5">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border px-1 text-center transition-colors duration-300 has-focus-visible:outline-2 has-focus-visible:outline-accent",
              value === o.value ? "border-foreground bg-surface" : "border-transparent bg-surface/70 hover:border-foreground/30",
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            <span className="font-display text-xl leading-none">{o.value}</span>
            <span className="hidden text-[0.6875rem] leading-tight text-muted sm:block">{o.label}</span>
          </label>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[0.6875rem] text-muted sm:hidden">
        <span>{options[0].label}</span>
        <span>{options[options.length - 1].label}</span>
      </div>
    </fieldset>
  );
}

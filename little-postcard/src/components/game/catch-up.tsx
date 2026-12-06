"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDay, getMission, type Mission } from "@/lib/game/missions";
import { shortDate } from "@/lib/game/schedule";
import { LIMITS } from "@/lib/game/validation";
import { saveResponse } from "@/app/a-little-game-for-two/actions";
import { useAction, useJourney } from "./journey-context";
import { ChoicePicker, EmojiPicker } from "./response-composer";

/**
 * Shown when more than one mission is waiting: the list of what's missing,
 * and a combined session that walks through the light ones with quick
 * answers (emoji, a choice or one short line). Nothing is ever auto-completed.
 */
export function CatchUpPanel() {
  const { view, select } = useJourney();
  const ids = view.snapshot.catchUp;
  const [sessionOpen, setSessionOpen] = useState(false);
  if (ids.length < 2 && !sessionOpen) return null;

  const missions = ids.map((id) => getMission(id)!).filter(Boolean);
  const light = missions.filter((m) => m.light);
  const dates = Object.fromEntries(view.snapshot.missions.map((m) => [m.id, m.date]));

  return (
    <section aria-labelledby="catchup-title" className="rounded-2xl border border-game-warm/50 bg-game-peach/40 p-5 md:p-6">
      <p className="eyebrow text-muted">Chơi bù</p>
      <h2 id="catchup-title" className="mt-2 font-display text-display-sm font-medium">
        {missions.length} khoảnh khắc nhỏ vẫn đang chờ
      </h2>
      <p className="mt-1 text-sm text-muted">
        Không cần vội. Bạn có thể trả lời nhanh bằng một biểu tượng, một lựa chọn hoặc một câu ngắn.
      </p>

      {sessionOpen ? (
        <QuickSession missions={light} onClose={() => setSessionOpen(false)} />
      ) : (
        <>
          <ul className="mt-4 flex flex-col divide-y divide-game-warm/30">
            {missions.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => select(m.id)}
                  className="group flex min-h-12 w-full items-center gap-3 py-2 text-left text-sm"
                >
                  <span className="w-14 shrink-0 text-xs text-muted tabular-nums">Day {formatDay(m.day)}</span>
                  <span className="min-w-0 flex-1 truncate">{m.title}</span>
                  <span className="text-xs text-muted">{shortDate(dates[m.id])}</span>
                  <ArrowRight aria-hidden className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" />
                </button>
              </li>
            ))}
          </ul>
          {light.length >= 2 ? (
            <Button className="mt-4" onClick={() => setSessionOpen(true)}>
              Chơi bù nhanh {light.length} nhiệm vụ nhẹ
            </Button>
          ) : null}
        </>
      )}
    </section>
  );
}

function QuickSession({ missions, onClose }: { missions: Mission[]; onClose: () => void }) {
  // Freeze the list when the session starts so finished items don't reshuffle it.
  const [queue] = useState(missions);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(0);
  const mission = queue[index];

  if (!mission) {
    return (
      <div className="mt-5 rounded-xl bg-surface p-5 text-center">
        <p className="font-display text-xl italic">
          {done > 0 ? `${done} little ${done > 1 ? "moments" : "moment"}, saved.` : "Để dành cho lần sau nhé."}
        </p>
        <Button className="mt-4" variant="outline" onClick={onClose}>
          Đóng phiên chơi bù
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-xl bg-surface p-5">
      <p className="text-xs text-muted">
        {index + 1} / {queue.length} · Day {formatDay(mission.day)}
      </p>
      <h3 className="mt-1 font-display text-display-sm font-medium">{mission.title}</h3>
      <p className="mt-1 text-sm text-muted">{mission.prompt}</p>
      <QuickAnswer
        key={mission.id}
        mission={mission}
        onSaved={() => {
          setDone((d) => d + 1);
          setIndex((i) => i + 1);
        }}
        onLater={() => setIndex((i) => i + 1)}
      />
      <button type="button" onClick={onClose} className="mt-3 min-h-11 text-sm text-muted underline-offset-4 hover:underline">
        Dừng phiên chơi bù
      </button>
    </div>
  );
}

function QuickAnswer({ mission, onSaved, onLater }: { mission: Mission; onSaved: () => void; onLater: () => void }) {
  const [emoji, setEmoji] = useState<string[]>([]);
  const [choices, setChoices] = useState<string[]>([]);
  const [color, setColor] = useState("");
  const [text, setText] = useState("");
  const action = useAction();

  return (
    <form
      className="mt-4 flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        action.run(() => saveResponse(mission.id, { emoji, choices, color, text }, "complete"), onSaved);
      }}
    >
      {mission.choices ? (
        <ChoicePicker mission={mission} value={choices} color={color} onChange={(c, col) => { setChoices(c); setColor(col); }} />
      ) : (
        <EmojiPicker value={emoji} onChange={setEmoji} />
      )}
      <label className="flex flex-col gap-1.5">
        <span className="text-sm text-muted">Một câu ngắn (không bắt buộc)</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={LIMITS.quickText}
          className="h-11 rounded-xl border border-border bg-surface px-4 text-base outline-none focus:border-foreground/50"
        />
      </label>
      <p aria-live="polite" className="text-sm text-destructive empty:hidden">{action.error}</p>
      <div className="flex gap-3">
        <Button type="submit" disabled={action.pending}>Lưu & tiếp</Button>
        <Button type="button" variant="ghost" onClick={onLater}>Để sau</Button>
      </div>
    </form>
  );
}

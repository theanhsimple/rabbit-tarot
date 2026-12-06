"use client";

import { cn } from "cn";
import { CHAPTERS, formatDay, MISSIONS } from "@/lib/game/missions";
import { missionState, TONE_CLASS } from "@/lib/game/labels";
import { shortDate } from "@/lib/game/schedule";
import { useJourney } from "./journey-context";

/** Journey Timeline: 4 chapters, 20 days, each with my state and a dot for the other player. */
export function JourneyTimeline() {
  const { view, selectedId, select } = useJourney();
  const { snapshot, partner } = view;

  return (
    <nav id="timeline" aria-labelledby="timeline-title" className="scroll-mt-(--header-height)">
      <h2 id="timeline-title" className="eyebrow text-muted">Journey Timeline</h2>
      <ol className="mt-4 flex flex-col gap-6">
        {CHAPTERS.map((chapter) => (
          <li key={chapter.id}>
            <p className="font-display text-lg leading-tight">
              <span className="text-muted">{String(chapter.number).padStart(2, "0")} · </span>
              {chapter.title}
            </p>
            <p className="text-xs text-muted">{chapter.subtitle}</p>
            <ol className="mt-2 flex flex-col">
              {MISSIONS.filter((m) => m.chapter === chapter.number).map((mission) => {
                const scheduled = snapshot.missions.find((s) => s.id === mission.id)!;
                const state = missionState(scheduled);
                const selected = selectedId === mission.id;
                const partnerStatus = partner?.statuses[mission.id];
                return (
                  <li key={mission.id}>
                    <button
                      type="button"
                      onClick={() => select(mission.id)}
                      aria-current={selected ? "step" : undefined}
                      className={cn(
                        "group flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors duration-300",
                        selected ? "bg-surface shadow-[0_4px_16px_-10px_rgb(41_40_36/0.25)]" : "hover:bg-surface/70",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-full font-display text-base tabular-nums",
                          scheduled.status === "completed"
                            ? "bg-series-me text-white"
                            : scheduled.isToday
                              ? "bg-foreground text-surface"
                              : "bg-surface-secondary text-foreground",
                        )}
                      >
                        {formatDay(mission.day)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-sm", scheduled.availability === "locked" && "text-muted")}>
                          {mission.title}
                        </span>
                        <span className="mt-0.5 flex items-center gap-2 text-[0.6875rem] text-muted">
                          {shortDate(scheduled.date)}
                          <span className={cn("rounded-full px-2 py-0.5", TONE_CLASS[state.tone])}>{state.label}</span>
                        </span>
                      </span>
                      {partner ? (
                        <span
                          title={`${partner.name}: ${partnerStatus === "completed" ? "đã hoàn thành" : partnerStatus === "skipped" ? "đã bỏ qua" : "chưa xong"}`}
                          className={cn(
                            "size-2.5 shrink-0 rounded-full border",
                            partnerStatus === "completed" ? "border-series-you bg-series-you" : "border-series-you/50",
                          )}
                        >
                          <span className="sr-only">
                            {partner.name}: {partnerStatus === "completed" ? "đã hoàn thành" : partnerStatus === "skipped" ? "đã bỏ qua" : "chưa xong"}
                          </span>
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ol>
    </nav>
  );
}

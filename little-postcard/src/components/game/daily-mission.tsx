"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Clock3, Lock, Undo2 } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { formatDay, getChapter, type Mission } from "@/lib/game/missions";
import { formatCountdown, missionState, TONE_CLASS } from "@/lib/game/labels";
import { shortDate, type ScheduledMission } from "@/lib/game/schedule";
import { reopenMission, startMission } from "@/app/a-little-game-for-two/actions";
import { AnswerView } from "./answer-view";
import { EmotionCheckin } from "./emotion-checkin";
import { useAction, useJourney } from "./journey-context";
import { MissionIllustration } from "./mission-illustration";
import { MODE_META, modesFor, ResponseComposer } from "./response-composer";

/** Daily Mission area: one main card, plus what comes next. */
export function DailyMission() {
  const { view, selectedId, select, missionById, now } = useJourney();
  const { snapshot } = view;
  const current = selectedId ? missionById(selectedId) : null;

  if (!current) {
    return (
      <section id="daily-mission" aria-label="Nhiệm vụ hôm nay" className="scroll-mt-(--header-height)">
        <div className="rounded-2xl bg-surface p-8 text-center shadow-[0_8px_24px_-12px_rgb(41_40_36/0.12)]">
          <p className="font-display text-display-sm">
            {snapshot.phase === "before"
              ? "Hành trình bắt đầu lúc 22:00 ngày 05/12."
              : snapshot.counts.completed + snapshot.counts.skipped === snapshot.counts.total
                ? "Bạn đã đi hết 20 khoảnh khắc nhỏ."
                : "Hôm nay không còn gì đang chờ bạn."}
          </p>
          <p className="mt-2 text-sm text-muted">
            {snapshot.nextActivation
              ? `Nhiệm vụ tiếp theo mở lúc 22:00 · ${formatCountdown(Date.parse(snapshot.nextActivation) - now.getTime())}.`
              : "Bạn có thể xem lại hành trình ở dòng thời gian."}
          </p>
        </div>
      </section>
    );
  }

  const next =
    snapshot.primary === current.mission.id && snapshot.upNext ? missionById(snapshot.upNext) : null;

  return (
    <section id="daily-mission" aria-label="Daily Mission" className="flex scroll-mt-[calc(var(--header-height)+16px)] flex-col gap-4">
      <MissionCard key={current.mission.id} mission={current.mission} scheduled={current.scheduled} />
      {next ? (
        <button
          type="button"
          onClick={() => select(next.mission.id)}
          className="group flex min-h-14 items-center justify-between gap-4 rounded-xl border border-border bg-surface/60 px-5 py-3 text-left text-sm transition-colors hover:border-foreground/30"
        >
          <span>
            <span className="text-muted">
              {current.scheduled.isCatchUp ? "Sau nhiệm vụ chơi bù · " : "Tiếp theo · "}
            </span>
            Day {formatDay(next.mission.day)} · {next.mission.title}
            {next.scheduled.availability === "locked" ? (
              <span className="text-muted"> · mở lúc 22:00</span>
            ) : null}
          </span>
          <ArrowRight aria-hidden className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </button>
      ) : null}
    </section>
  );
}

function MissionCard({ mission, scheduled }: { mission: Mission; scheduled: ScheduledMission }) {
  const { view, now, select } = useJourney();
  const progress = view.myProgress[mission.id];
  const partnerAnswer = view.partnerProgress?.[mission.id];
  const partnerStatus = view.partner?.statuses[mission.id];
  const checkin = view.myCheckins.find((c) => c.missionId === mission.id);
  const chapter = getChapter(mission.chapter);
  const state = missionState(scheduled);
  const locked = scheduled.availability === "locked";
  const status = scheduled.status;

  const [editing, setEditing] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const begin = useAction();
  const reopen = useAction();

  useEffect(() => {
    if (!justSaved) return;
    const t = window.setTimeout(() => setJustSaved(false), 3200);
    return () => window.clearTimeout(t);
  }, [justSaved]);

  const later = () => {
    const nextId = view.snapshot.upNext && view.snapshot.upNext !== mission.id ? view.snapshot.upNext : null;
    if (nextId) select(nextId);
    else document.getElementById("timeline")?.scrollIntoView({ behavior: "smooth" });
  };

  const showComposer = !locked && (status === "in_progress" || editing);

  return (
    <article
      aria-labelledby={`title-${mission.id}`}
      className="relative overflow-hidden rounded-2xl bg-surface shadow-[0_1px_2px_rgb(41_40_36/0.04),0_12px_32px_-16px_rgb(41_40_36/0.18)]"
    >
      <header className="flex flex-col gap-5 p-5 pb-0 md:p-8 md:pb-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted">
          <span className="eyebrow text-foreground">Day {formatDay(mission.day)}</span>
          <span aria-hidden>·</span>
          <span>Chương {String(chapter.number).padStart(2, "0")} · {chapter.title}</span>
          <span aria-hidden>·</span>
          <span>{shortDate(scheduled.date)}</span>
          <span className={cn("ml-auto rounded-full px-2.5 py-1 text-[0.6875rem] font-medium", TONE_CLASS[state.tone])}>
            {state.label}
          </span>
        </div>
        <div className="flex items-start gap-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">Chủ đề · {mission.theme}</p>
            <h2 id={`title-${mission.id}`} className="mt-2 font-display text-display-md font-medium text-balance">
              {mission.title}
            </h2>
          </div>
          <MissionIllustration motif={mission.motif} chapter={mission.chapter} className="hidden sm:flex" />
        </div>
        <p className="font-display text-xl leading-snug italic text-muted">{mission.lead}</p>
        <p className="text-[0.9375rem] leading-relaxed text-pretty">{mission.prompt}</p>
      </header>

      <div className="flex flex-col gap-6 p-5 md:p-8">
        {status === "pending" && !locked ? (
          <>
            <ol className="flex flex-col gap-2.5 text-sm leading-relaxed">
              {mission.instructions.map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-game-peach text-[0.6875rem] tabular-nums">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <MissionMeta mission={mission} />
            <p aria-live="polite" className="text-sm text-destructive empty:hidden">{begin.error}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button size="lg" disabled={begin.pending} onClick={() => begin.run(() => startMission(mission.id))}>
                Bắt đầu nhiệm vụ
              </Button>
              <Button size="lg" variant="ghost" onClick={later}>
                Để sau
              </Button>
            </div>
          </>
        ) : null}

        {locked ? (
          <div className="flex items-center gap-4 rounded-xl bg-game-ivory p-4">
            <Lock aria-hidden className="size-5 shrink-0 text-muted" strokeWidth={1.5} />
            <p className="text-sm">
              Nhiệm vụ mở lúc <strong className="font-medium">22:00 · {shortDate(scheduled.date)}</strong>
              <span className="text-muted"> · {formatCountdown(Date.parse(scheduled.unlockAt) - now.getTime())}</span>
            </p>
          </div>
        ) : null}

        {showComposer ? (
          <>
            {status === "in_progress" ? <MissionMeta mission={mission} /> : null}
            <ResponseComposer
              mission={mission}
              content={progress?.content}
              media={progress?.media ?? []}
              completed={status === "completed"}
              onCompleted={() => {
                setEditing(false);
                setJustSaved(true);
              }}
              onLater={later}
              onCancelEdit={editing ? () => setEditing(false) : undefined}
            />
          </>
        ) : null}

        {status === "completed" && !editing ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-border p-4 md:p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-xs text-muted">Câu trả lời của bạn</p>
                <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
                  Chỉnh sửa
                </Button>
              </div>
              {progress ? <AnswerView mission={mission} content={progress.content} media={progress.media} /> : null}
            </div>
          </div>
        ) : null}

        {status === "skipped" ? (
          <div className="flex flex-col gap-3 rounded-xl bg-game-ivory p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">Bạn đã bỏ qua nhiệm vụ này. Không sao cả.</p>
            <Button size="sm" variant="outline" disabled={reopen.pending} onClick={() => reopen.run(() => reopenMission(mission.id))}>
              <Undo2 aria-hidden /> Trả lời lại
            </Button>
          </div>
        ) : null}

        {(status === "completed" || status === "skipped") && !editing ? (
          <EmotionCheckin key={checkin?.updatedAt ?? "new"} missionId={mission.id} existing={checkin} />
        ) : null}

        {view.partner && !locked ? (
          <PartnerAnswer
            name={view.partner.name}
            mission={mission}
            status={partnerStatus}
            answer={partnerAnswer}
            sharing={view.partner.shareResponses}
          />
        ) : null}
      </div>

      {justSaved ? <MomentSaved /> : null}
    </article>
  );
}

function MissionMeta({ mission }: { mission: Mission }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-muted">
      <span className="inline-flex items-center gap-1.5">
        <Clock3 aria-hidden className="size-3.5" strokeWidth={1.5} /> Khoảng {mission.estimatedMinutes} phút
      </span>
      <span className="inline-flex flex-wrap items-center gap-2">
        Trả lời bằng:
        {modesFor(mission).map((m) => {
          const Icon = MODE_META[m].icon;
          return (
            <span key={m} className="inline-flex items-center gap-1 rounded-full bg-game-ivory px-2 py-1">
              <Icon aria-hidden className="size-3" strokeWidth={1.5} />
              {MODE_META[m].label}
            </span>
          );
        })}
      </span>
    </div>
  );
}

function PartnerAnswer({
  name,
  mission,
  status,
  answer,
  sharing,
}: {
  name: string;
  mission: Mission;
  status?: string;
  answer?: import("@/lib/game/view").ProgressView;
  sharing: boolean;
}) {
  const done = status === "completed";
  return (
    <div className="rounded-xl border border-dashed border-series-you/40 p-4 md:p-5">
      <p className="flex items-center gap-2 text-xs text-muted">
        <span aria-hidden className="size-2 rounded-full bg-series-you" />
        {name}
      </p>
      {answer && done ? (
        <div className="mt-3">
          <AnswerView mission={mission} content={answer.content} media={answer.media} />
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted">
          {done
            ? sharing
              ? "Đã hoàn thành."
              : "Đã hoàn thành · câu trả lời đang được giữ riêng."
            : status === "skipped"
              ? "Đã bỏ qua nhiệm vụ này."
              : "Chưa trả lời. Không sao, mỗi người một nhịp."}
        </p>
      )}
    </div>
  );
}

/** “One little moment, saved.” — a soft seal that fades on its own. */
function MomentSaved() {
  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-x-0 top-6 z-10 flex justify-center px-4"
    >
      <div className="flex animate-moment-saved items-center gap-3 rounded-full bg-foreground px-5 py-3 text-sm text-surface shadow-lg">
        <span aria-hidden className="flex size-6 animate-seal items-center justify-center rounded-full bg-game-warm text-xs text-foreground">
          ✦
        </span>
        <span className="font-display text-lg italic">One little moment, saved.</span>
      </div>
    </div>
  );
}

"use client";

import { cn } from "cn";
import { formatDay } from "@/lib/game/missions";
import { shortDate } from "@/lib/game/schedule";
import { useJourney } from "./journey-context";

/** Journey Dashboard: where the two players are, without pressure. */
export function JourneyDashboard() {
  const { view } = useJourney();
  const { snapshot, me, partner } = view;
  const { counts } = snapshot;

  const headline =
    snapshot.phase === "before"
      ? "Hành trình sắp bắt đầu"
      : snapshot.phase === "ended"
        ? "Hành trình đã khép lại"
        : `Day ${formatDay(snapshot.headlineDay)} / ${counts.total}`;

  const stats = [
    { label: "Hoàn thành", value: counts.completed },
    { label: "Đang chờ", value: counts.pending },
    { label: "Chơi bù", value: counts.catchUp },
    snapshot.phase === "finale" || snapshot.phase === "ended"
      ? { label: snapshot.phase === "finale" ? "Ngày cuối" : "Đã khép lại", value: "24/12" }
      : { label: "Ngày còn lại", value: snapshot.daysRemaining },
  ];

  return (
    <section aria-labelledby="dashboard-title" className="rounded-2xl bg-surface p-4 sm:p-5 shadow-[0_1px_2px_rgb(41_40_36/0.04),0_8px_24px_-12px_rgb(41_40_36/0.12)] md:p-8">
      <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow text-muted">Journey Dashboard</p>
          <h2 id="dashboard-title" className="mt-2 font-display text-display-md font-medium uppercase tracking-[0.04em] [font-variant-numeric:lining-nums]">
            {headline}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {counts.completed} of {counts.total} little moments completed
          </p>
        </div>
        <p className="text-sm text-muted md:text-right">
          Kết thúc: <span className="text-foreground">Christmas Eve · {shortDate(view.game.endDate)}/2026</span>
        </p>
      </div>

      {/* A quiet journey line, not a score: one mark per day */}
      <ol aria-label="20 ngày của hành trình" className="mt-6 grid grid-cols-20 gap-[3px]">
        {snapshot.missions.map((m) => (
          <li
            key={m.id}
            title={`Day ${formatDay(m.day)}`}
            className={cn(
              "h-1.5 rounded-full transition-colors duration-500",
              m.status === "completed"
                ? "bg-series-me"
                : m.status === "skipped"
                  ? "bg-game-secondary/40"
                  : m.isCatchUp
                    ? "bg-game-warm/60"
                    : m.isToday
                      ? "bg-game-warm"
                      : "bg-surface-secondary",
            )}
          >
            <span className="sr-only">
              Day {formatDay(m.day)}: {m.status === "completed" ? "đã hoàn thành" : m.isCatchUp ? "chơi bù" : m.availability === "locked" ? "chưa mở" : "đang chờ"}
            </span>
          </li>
        ))}
      </ol>

      <dl className="mt-5 grid grid-cols-4 gap-x-3 border-t border-border pt-5 md:mt-6 md:pt-6">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-[0.6875rem] leading-tight text-muted sm:text-xs">{s.label}</dt>
            <dd className="mt-1.5 font-display text-2xl leading-none font-medium tabular-nums [font-variant-numeric:lining-nums_tabular-nums] md:text-3xl">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 grid grid-cols-2 gap-2 md:mt-6 md:gap-3">
        <PlayerTile
          label={`${me.label}: Me`}
          name={me.name}
          completed={counts.completed}
          tone="me"
        />
        {partner ? (
          <PlayerTile
            label={`${partner.label}: You`}
            name={partner.name}
            completed={partner.completed}
            tone="you"
            note={partner.active ? undefined : "Quyền truy cập đang tạm dừng"}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-border p-4 text-sm text-muted">
            Người thứ hai chưa được mời.
          </div>
        )}
      </div>
    </section>
  );
}

function PlayerTile({
  label,
  name,
  completed,
  tone,
  note,
}: {
  label: string;
  name: string;
  completed: number;
  tone: "me" | "you";
  note?: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-xl bg-game-ivory p-3 md:gap-3 md:p-4">
      <span
        aria-hidden
        className={cn(
          "hidden size-10 shrink-0 items-center sm:flex justify-center rounded-full font-display text-lg text-white",
          tone === "me" ? "bg-series-me" : "bg-series-you",
        )}
      >
        {name.trim().charAt(0).toUpperCase() || "?"}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="text-xs text-muted">{note ?? `${completed} khoảnh khắc đã lưu`}</p>
      </div>
    </div>
  );
}

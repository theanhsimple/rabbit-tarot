"use client";

import { useMemo, useState } from "react";
import { cn } from "cn";
import { CHAPTERS, formatDay, getMission, MISSIONS } from "@/lib/game/missions";
import { energyScoreLabel, MOOD_LABELS, moodLabel, moodScoreLabel } from "@/lib/game/emotions";
import type { CheckinView } from "@/lib/game/view";
import { useJourney } from "./journey-context";

type Metric = "mood" | "energy";
type Who = "me" | "partner" | "both";

interface Series {
  key: "me" | "partner";
  name: string;
  color: string;
  byDay: Map<number, CheckinView>;
}

/**
 * Our Emotional Journey: mood and energy lines (gaps where there is no
 * check-in, never zero) and a landscape of how often each feeling came up.
 * Every number comes from check-ins the players actually saved.
 */
export function EmotionalJourney({ compact = false }: { compact?: boolean }) {
  const { view, select } = useJourney();
  const partnerShared = view.partnerCheckins !== null;
  const [who, setWho] = useState<Who>(view.jointView ? "both" : "me");
  const [chapter, setChapter] = useState<number | null>(null);

  const series = useMemo(() => {
    const mine: Series = {
      key: "me",
      name: view.me.name,
      color: "var(--series-me)",
      byDay: new Map(view.myCheckins.map((c) => [c.day, c])),
    };
    const theirs: Series | null =
      view.partner && view.partnerCheckins
        ? {
            key: "partner",
            name: view.partner.name,
            color: "var(--series-you)",
            byDay: new Map(view.partnerCheckins.map((c) => [c.day, c])),
          }
        : null;
    if (who === "partner" && theirs) return [theirs];
    if (who === "both" && view.jointView && theirs) return [mine, theirs];
    return [mine];
  }, [view, who]);

  const days = MISSIONS.filter((m) => chapter === null || m.chapter === chapter).map((m) => m.day);
  const hasData = series.some((s) => days.some((d) => s.byDay.has(d)));

  const openMission = (day: number) => select(MISSIONS[day - 1].id);

  return (
    <section aria-labelledby="emotional-journey-title" className={cn("flex flex-col gap-6", !compact && "rounded-2xl bg-surface p-5 md:p-8")}>
      {!compact ? (
        <div>
          <p className="eyebrow text-muted">Emotion Dashboard</p>
          <h2 id="emotional-journey-title" className="mt-2 font-display text-display-md font-medium">Our Emotional Journey</h2>
          <p className="mt-1 font-display text-lg italic text-muted">Every feeling has its own place.</p>
        </div>
      ) : (
        <h3 id="emotional-journey-title" className="sr-only">Our Emotional Journey</h3>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Segmented
          label="Xem cảm xúc của"
          value={who}
          onChange={(v) => setWho(v as Who)}
          options={[
            { value: "me", label: "Của tôi" },
            { value: "partner", label: view.partner?.name ?? "Người còn lại", disabled: !partnerShared, hint: "Người còn lại chưa chia sẻ check-in" },
            { value: "both", label: "Cùng nhau", disabled: !view.jointView, hint: "Cần cả hai cùng đồng ý chia sẻ" },
          ]}
        />
        <Segmented
          label="Lọc theo chặng"
          value={chapter === null ? "all" : String(chapter)}
          onChange={(v) => setChapter(v === "all" ? null : Number(v))}
          options={[
            { value: "all", label: "Tất cả" },
            ...CHAPTERS.map((c) => ({ value: String(c.number), label: `Chặng ${String(c.number).padStart(2, "0")}` })),
          ]}
        />
      </div>

      {!view.jointView && view.partner ? (
        <p className="text-xs text-muted">
          Chế độ xem chung mở khi cả hai cùng bật “Chia sẻ check-in cảm xúc” trong phần Quyền riêng tư.
        </p>
      ) : null}

      {hasData ? (
        <>
          <ChartBlock title="Mood Journey" metric="mood" series={series} days={days} onOpen={openMission} />
          <ChartBlock title="Energy Journey" metric="energy" series={series} days={days} onOpen={openMission} />
          <MoodLandscape series={series} days={days} />
        </>
      ) : (
        <div className="rounded-xl bg-game-ivory px-6 py-10 text-center">
          <p className="font-display text-xl">Chưa có check-in nào ở đây.</p>
          <p className="mt-1 text-sm text-muted">
            Sau mỗi nhiệm vụ, bạn có thể ghi lại cảm xúc của mình. Biểu đồ chỉ vẽ từ những gì bạn đã gửi.
          </p>
        </div>
      )}
    </section>
  );
}

function Segmented({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; disabled?: boolean; hint?: string }[];
}) {
  return (
    <div role="radiogroup" aria-label={label} className="scrollbar-none flex gap-1 overflow-x-auto rounded-full bg-game-ivory p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={o.disabled}
          title={o.disabled ? o.hint : undefined}
          onClick={() => onChange(o.value)}
          className={cn(
            "min-h-10 shrink-0 rounded-full px-4 text-sm whitespace-nowrap transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-40",
            value === o.value ? "bg-surface shadow-sm" : "text-muted hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const ROW = 34;
const TOP = 16;
const LEFT = 30;
const COL = 44;

function ChartBlock({
  title,
  metric,
  series,
  days,
  onOpen,
}: {
  title: string;
  metric: Metric;
  series: Series[];
  days: number[];
  onOpen: (day: number) => void;
}) {
  const [active, setActive] = useState<{ s: number; day: number } | null>(null);
  const width = LEFT + days.length * COL + 8;
  const height = TOP + ROW * 4 + 40;
  const x = (i: number) => LEFT + i * COL + COL / 2;
  const y = (v: number) => TOP + (5 - v) * ROW;
  const value = (c: CheckinView) => (metric === "mood" ? c.moodScore : c.energyScore);
  const scaleLabel = metric === "mood" ? moodScoreLabel : energyScoreLabel;

  const activeCheckin = active ? series[active.s]?.byDay.get(active.day) : undefined;
  const activeIndex = active ? days.indexOf(active.day) : -1;

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-display text-xl">{title}</span>
        <span className="flex items-center gap-4 text-xs text-muted">
          {series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-1.5 rounded-full border border-muted-foreground" /> Chưa có dữ liệu
          </span>
        </span>
      </figcaption>

      <div className="relative -mx-1 overflow-x-auto px-1 pb-1" onMouseLeave={() => setActive(null)}>
        <div className="relative" style={{ minWidth: width }}>
          <svg viewBox={`0 0 ${width} ${height}`} className="block w-full" role="img" aria-label={`${title}: điểm từ 1 đến 5 theo từng ngày`}>
            {[1, 2, 3, 4, 5].map((v) => (
              <g key={v}>
                <line x1={LEFT} x2={width - 8} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeDasharray={v === 3 ? undefined : "2 4"} />
                <text x={LEFT - 10} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{v}</text>
              </g>
            ))}
            {days.map((d, i) => {
              const empty = series.every((s) => !s.byDay.has(d));
              return (
                <g key={d}>
                  <text x={x(i)} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">{formatDay(d)}</text>
                  {empty ? <circle cx={x(i)} cy={height - 26} r="2.5" fill="none" stroke="var(--muted-foreground)" /> : null}
                </g>
              );
            })}
            {series.map((s, si) => {
              // Connect only consecutive days that both have data; missing days stay a gap.
              const segments: string[] = [];
              days.forEach((d, i) => {
                const prev = days[i - 1];
                const a = prev !== undefined && prev === d - 1 ? s.byDay.get(prev) : undefined;
                const b = s.byDay.get(d);
                if (a && b) segments.push(`M${x(i - 1)},${y(value(a))} L${x(i)},${y(value(b))}`);
              });
              return (
                <g key={s.key}>
                  <path d={segments.join(" ")} fill="none" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
                  {days.map((d, i) => {
                    const c = s.byDay.get(d);
                    if (!c) return null;
                    const on = active?.s === si && active.day === d;
                    return (
                      <circle
                        key={d}
                        cx={x(i)}
                        cy={y(value(c)) + (series.length > 1 ? (si === 0 ? -1.5 : 1.5) : 0)}
                        r={on ? 6.5 : 4.5}
                        fill={on ? s.color : "var(--surface)"}
                        stroke={s.color}
                        strokeWidth="2"
                        tabIndex={0}
                        role="button"
                        aria-label={`Day ${formatDay(d)}, ${s.name}: ${value(c)} – ${scaleLabel(value(c))}`}
                        className="cursor-pointer outline-none focus-visible:stroke-[3]"
                        onMouseEnter={() => setActive({ s: si, day: d })}
                        onFocus={() => setActive({ s: si, day: d })}
                        onClick={() => setActive({ s: si, day: d })}
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>

          {active && activeCheckin ? (
            <div
              className="absolute z-10 w-56 -translate-x-1/2 rounded-xl bg-surface p-3 text-left text-xs shadow-[0_8px_24px_-8px_rgb(41_40_36/0.3)]"
              style={{
                left: `clamp(7rem, ${((x(activeIndex)) / width) * 100}%, calc(100% - 7rem))`,
                top: `${(y(value(activeCheckin)) / height) * 100}%`,
                transform: "translate(-50%, 14px)",
              }}
            >
              <p className="font-medium">
                Day {formatDay(active.day)} · {getMission(MISSIONS[active.day - 1].id)?.title}
              </p>
              <p className="mt-1 text-muted">{series[active.s].name}</p>
              <p className="mt-1">
                {value(activeCheckin)} · {scaleLabel(value(activeCheckin))}
              </p>
              <p className="mt-1 text-muted">{activeCheckin.moodLabels.map(moodLabel).join(", ")}</p>
              <button
                type="button"
                onClick={() => onOpen(active.day)}
                className="mt-2 min-h-9 text-xs font-medium underline underline-offset-4"
              >
                Xem nhiệm vụ ngày này
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </figure>
  );
}

/** Mood Landscape: how often each feeling came up, counted from real check-ins. */
function MoodLandscape({ series, days }: { series: Series[]; days: number[] }) {
  const counts = MOOD_LABELS.map((m) => ({
    ...m,
    bySeries: series.map((s) => days.filter((d) => s.byDay.get(d)?.moodLabels.includes(m.id)).length),
  }))
    .map((m) => ({ ...m, total: m.bySeries.reduce((a, b) => a + b, 0) }))
    .filter((m) => m.total > 0)
    .sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...counts.map((c) => c.total));

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="font-display text-xl">Mood Landscape</figcaption>
      <ul className="flex flex-col gap-2.5">
        {counts.map((c) => (
          <li key={c.id} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
            <span className="truncate">{c.label}</span>
            <span className="flex h-3 overflow-hidden rounded-full bg-game-ivory" aria-hidden>
              {c.bySeries.map((n, i) => (
                <span
                  key={series[i].key}
                  className="h-full"
                  style={{ width: `${(n / max) * 100}%`, background: series[i].color, opacity: 0.85 }}
                />
              ))}
            </span>
            <span className="text-xs text-muted tabular-nums">
              {series.length > 1 ? c.bySeries.join(" + ") : c.total} lần
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

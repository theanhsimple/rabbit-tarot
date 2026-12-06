import type { ScheduledMission } from "./schedule";
import { shortDate } from "./schedule";

export type StatusTone = "done" | "active" | "catchup" | "today" | "locked" | "skipped";

/** One human label per mission state, from the player's point of view. */
export function missionState(m: ScheduledMission): { label: string; tone: StatusTone } {
  if (m.status === "completed") return { label: "Đã hoàn thành", tone: "done" };
  if (m.status === "skipped") return { label: "Đã bỏ qua", tone: "skipped" };
  if (m.availability === "locked") {
    return m.isToday
      ? { label: "Mở lúc 22:00 tối nay", tone: "locked" }
      : { label: `Mở lúc 22:00 · ${shortDate(m.date)}`, tone: "locked" };
  }
  if (m.isCatchUp) return { label: m.status === "in_progress" ? "Chơi bù · đang làm" : "Chơi bù", tone: "catchup" };
  if (m.status === "in_progress") return { label: "Đang làm", tone: "active" };
  return { label: m.isToday ? "Hôm nay" : "Đang chờ", tone: "today" };
}

export const TONE_CLASS: Record<StatusTone, string> = {
  done: "bg-game-green/30 text-[#4d5e47]",
  active: "bg-game-peach text-[#8a5a3f]",
  catchup: "bg-game-warm/30 text-[#86553a]",
  today: "bg-foreground text-surface",
  locked: "bg-surface-secondary text-muted",
  skipped: "bg-surface-secondary text-muted",
};

/** "còn 2 giờ 15 phút" */
export function formatCountdown(ms: number): string {
  if (ms <= 0) return "ngay bây giờ";
  const minutes = Math.ceil(ms / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  if (days > 0) return `còn ${days} ngày ${hours} giờ`;
  if (hours > 0) return `còn ${hours} giờ ${mins} phút`;
  return `còn ${mins} phút`;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

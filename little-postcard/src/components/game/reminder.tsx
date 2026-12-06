"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bell, BellRing, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDay } from "@/lib/game/missions";
import { useJourney } from "./journey-context";

const TITLE = "It’s time for a little moment together.";
const BODY = "Hôm nay có một điều nhỏ bé đang chờ hai bạn khám phá.";
const SEEN_KEY = "lp-game:last-seen-unlock";

type Permission = NotificationPermission | "unsupported";
const noopSubscribe = () => () => {};

/**
 * 22:00 reminder, honest about what a website can do:
 * - while the page is open, a gentle in-app banner at 22:00;
 * - a browser notification only if the player turned it on themselves
 *   (and only while a tab is open — there is no push server);
 * - otherwise a "welcome back" banner when a mission opened since the last visit.
 */
export function Reminder() {
  const { view, now, select } = useJourney();
  const { snapshot } = view;
  const [banner, setBanner] = useState<null | "time" | "returning">(null);
  // Re-read after the player answers the permission prompt.
  const [asked, setAsked] = useState(0);
  const permission = useSyncExternalStore<Permission>(
    noopSubscribe,
    () => (asked >= 0 && typeof Notification !== "undefined" ? Notification.permission : "unsupported"),
    () => "default",
  );
  const nowRef = useRef(now);
  useEffect(() => {
    nowRef.current = now;
  }, [now]);

  // Latest mission that has opened, and whether it still waits for me.
  const opened = snapshot.missions.filter((m) => m.availability === "open");
  const latest = opened[opened.length - 1];
  const latestWaiting = latest && latest.status !== "completed" && latest.status !== "skipped";

  // "Nhắc khi quay lại": a mission opened since this browser last looked.
  useEffect(() => {
    if (!latest) return;
    const seen = window.localStorage.getItem(SEEN_KEY);
    window.localStorage.setItem(SEEN_KEY, latest.unlockAt);
    if (seen && seen !== latest.unlockAt && latestWaiting) {
      const t = window.setTimeout(() => setBanner((b) => b ?? "returning"), 0);
      return () => window.clearTimeout(t);
    }
  }, [latest, latestWaiting]);

  // 22:00 while the page is open: a timer to the next activation.
  const next = snapshot.nextActivation;
  useEffect(() => {
    if (!next) return;
    const wait = Date.parse(next) - nowRef.current.getTime();
    if (wait > 2 ** 31 - 1) return; // more than ~24 days away
    const t = window.setTimeout(() => {
      setBanner("time");
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          const n = new Notification(TITLE, { body: BODY, tag: "little-game-2200", icon: "/favicon.ico" });
          n.onclick = () => {
            window.focus();
            document.getElementById("daily-mission")?.scrollIntoView({ behavior: "smooth" });
          };
        } catch {
          // Some mobile browsers only allow notifications from a service worker; the banner covers it.
        }
      }
    }, Math.max(0, wait));
    return () => window.clearTimeout(t);
  }, [next]);

  function openToday() {
    setBanner(null);
    const id = snapshot.todayDay ? `day-${formatDay(snapshot.todayDay)}` : snapshot.primary;
    if (id) select(id);
  }

  async function enable() {
    if (typeof Notification === "undefined") return;
    await Notification.requestPermission();
    setAsked((n) => n + 1);
  }

  return (
    <>
      {banner ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl bg-foreground p-5 text-surface sm:flex-row sm:items-center sm:justify-between md:px-6"
        >
          <div className="flex gap-3">
            <BellRing aria-hidden className="mt-1 size-5 shrink-0 text-game-warm" strokeWidth={1.5} />
            <div>
              <p className="font-display text-xl italic">{banner === "time" ? TITLE : "Chào mừng bạn quay lại."}</p>
              <p className="mt-0.5 text-sm text-surface/75">{BODY}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="inverse" onClick={openToday}>
              Open Today’s Mission
            </Button>
            <Button variant="ghost" size="icon" className="text-surface hover:bg-white/10" aria-label="Đóng nhắc nhở" onClick={() => setBanner(null)}>
              <X aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}

      {snapshot.nextActivation && permission === "default" ? (
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
          <Bell aria-hidden className="size-4" strokeWidth={1.5} />
          Mỗi tối 22:00 có một nhiệm vụ mới.
          <button type="button" onClick={enable} className="min-h-11 underline underline-offset-4 hover:text-foreground">
            Nhắc tôi trên trình duyệt này
          </button>
        </p>
      ) : null}
      {snapshot.nextActivation && permission === "granted" ? (
        <p className="inline-flex items-center gap-2 text-xs text-muted">
          <Bell aria-hidden className="size-3.5" strokeWidth={1.5} />
          Đã bật nhắc trên trình duyệt này, khi trang đang mở lúc 22:00.
        </p>
      ) : null}
    </>
  );
}

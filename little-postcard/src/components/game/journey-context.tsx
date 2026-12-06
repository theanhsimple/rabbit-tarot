"use client";

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { JourneyView } from "@/lib/game/view";
import type { ScheduledMission } from "@/lib/game/schedule";
import { getMission, type Mission } from "@/lib/game/missions";

interface JourneyContextValue {
  view: JourneyView;
  /** Live clock, anchored to the server's time so QA overrides stay consistent */
  now: Date;
  selectedId: string | null;
  select: (missionId: string, opts?: { scroll?: boolean }) => void;
  missionById: (id: string) => { mission: Mission; scheduled: ScheduledMission } | null;
  /** Re-fetch the journey (e.g. when 22:00 passes) */
  reload: () => void;
}

const JourneyContext = createContext<JourneyContextValue | null>(null);

export function useJourney() {
  const ctx = use(JourneyContext);
  if (!ctx) throw new Error("useJourney must be used inside <JourneyProvider>");
  return ctx;
}

export function JourneyProvider({ view, children }: { view: JourneyView; children: React.ReactNode }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  // Anchor the client clock to the server snapshot time.
  const anchor = useRef({ server: Date.parse(view.snapshot.now), client: 0 });
  const [now, setNow] = useState(() => new Date(view.snapshot.now));
  useEffect(() => {
    anchor.current = { server: Date.parse(view.snapshot.now), client: Date.now() };
    const tick = () =>
      setNow(new Date(anchor.current.server + (Date.now() - anchor.current.client)));
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, [view.snapshot.now]);

  const [selectedId, setSelectedId] = useState<string | null>(
    view.snapshot.primary ?? view.snapshot.upNext,
  );

  const select = useCallback((missionId: string, opts?: { scroll?: boolean }) => {
    setSelectedId(missionId);
    if (opts?.scroll !== false) {
      requestAnimationFrame(() =>
        document.getElementById("daily-mission")?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    }
  }, []);

  const missionById = useCallback(
    (id: string) => {
      const mission = getMission(id);
      const scheduled = view.snapshot.missions.find((m) => m.id === id);
      return mission && scheduled ? { mission, scheduled } : null;
    },
    [view.snapshot.missions],
  );

  const reload = useCallback(() => startTransition(() => router.refresh()), [router]);

  // Refresh when an activation time passes or the tab comes back after a while.
  useEffect(() => {
    const next = view.snapshot.nextActivation ? Date.parse(view.snapshot.nextActivation) : null;
    if (next && now.getTime() >= next) reload();
  }, [now, view.snapshot.nextActivation, reload]);
  useEffect(() => {
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 5 * 60_000) reload();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [reload]);

  const value = useMemo(
    () => ({ view, now, selectedId, select, missionById, reload }),
    [view, now, selectedId, select, missionById, reload],
  );
  return <JourneyContext value={value}>{children}</JourneyContext>;
}

/** Runs a server action with a pending flag and a friendly error message. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(
    <T,>(
      action: () => Promise<{ ok: true; data?: T } | { ok: false; error: string }>,
      onSuccess?: (data: T | undefined) => void,
    ) => {
      setError(null);
      startTransition(async () => {
        try {
          const result = await action();
          if (result.ok) onSuccess?.(result.data);
          else setError(result.error);
        } catch {
          setError("Không kết nối được. Bạn kiểm tra mạng rồi thử lại nhé.");
        }
      });
    },
    [],
  );
  return { pending, error, setError, run };
}

"use client";

import type { JourneyView } from "@/lib/game/view";
import { CatchUpPanel } from "./catch-up";
import { DailyMission } from "./daily-mission";
import { EmotionalJourney } from "./emotional-journey";
import { Finale } from "./finale";
import { JourneyDashboard } from "./journey-dashboard";
import { JourneyProvider } from "./journey-context";
import { JourneyTimeline } from "./journey-timeline";
import { PrivacySettings } from "./privacy-settings";
import { Reminder } from "./reminder";

/**
 * The signed-in journey. Mobile: dashboard, today's mission first, then the
 * timeline. Desktop: timeline on the left, Daily Mission on the right, the
 * emotion charts full width below.
 */
export function JourneyApp({ view }: { view: JourneyView }) {
  return (
    <JourneyProvider view={view}>
      <div className="flex flex-col gap-8 md:gap-10">
        <Reminder />
        <JourneyDashboard />
        {view.snapshot.finaleVisible && view.myProgress["day-20"]?.status === "completed" ? <Finale /> : null}

        <div className="grid gap-8 lg:grid-cols-[minmax(18rem,22rem)_1fr] lg:gap-10">
          <div className="order-2 lg:order-1">
            <div className="lg:sticky lg:top-[calc(var(--header-height)+24px)] lg:max-h-[calc(100dvh-var(--header-height)-48px)] lg:overflow-y-auto lg:pr-2">
              <JourneyTimeline />
            </div>
          </div>
          <div className="order-1 flex min-w-0 flex-col gap-6 lg:order-2">
            <CatchUpPanel />
            <DailyMission />
          </div>
        </div>

        {view.snapshot.finaleVisible && view.myProgress["day-20"]?.status !== "completed" ? <Finale /> : null}
        <EmotionalJourney />
        <PrivacySettings />
      </div>
    </JourneyProvider>
  );
}

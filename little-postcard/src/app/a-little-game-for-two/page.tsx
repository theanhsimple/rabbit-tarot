import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { HeroIllustration } from "@/components/game/hero-illustration";
import { JoinPanel } from "@/components/game/join-panel";
import { JourneyApp } from "@/components/game/journey-app";
import { MissionIllustration } from "@/components/game/mission-illustration";
import { CHAPTERS, MISSIONS } from "@/lib/game/missions";
import { buildJourneyView } from "@/lib/game/service";
import { gameNow, getPlayerSession } from "@/lib/game/session";
import { getGameStore } from "@/lib/game/store";

export const metadata: Metadata = {
  title: "A Little Game for Two",
  description: "20 Days. 20 Little Moments. One Journey Together.",
  // A private journey: the page can be visited, but should not be indexed.
  robots: { index: false, follow: false },
};

const facts = [
  { value: "20", label: "Days" },
  { value: "2", label: "Players" },
  { value: "1", label: "Journey" },
];

const principles = [
  "Không có điểm số, không thắng thua.",
  "Không bắt buộc trả lời, có thể bỏ qua bất cứ lúc nào.",
  "Mỗi nhiệm vụ chỉ khoảng 3–7 phút.",
  "Trả lời bằng chữ, ảnh, ghi âm, âm nhạc hay một biểu tượng.",
];

export default function LittleGamePage({ searchParams }: PageProps<"/a-little-game-for-two">) {
  return (
    <main id="main" className="flex-1 bg-game-ivory">
      {/* Hero */}
      <Container className="grid items-center gap-10 pt-12 pb-14 md:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pt-20 lg:pb-20">
        <div className="animate-on-load">
          <p className="eyebrow text-accent">Little Postcard · Interactive Experience</p>
          <h1 className="mt-4 font-display text-display-xl font-medium text-balance">A Little Game for Two</h1>
          <p className="mt-3 font-display text-xl italic text-muted md:text-2xl">
            20 Days. 20 Little Moments. One Journey Together.
          </p>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-pretty">
            20 ngày để hiểu nhau hơn, lắng nghe nhiều hơn và cùng lưu giữ những điều nhỏ bé.
          </p>
          <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-4">
            {facts.map((f) => (
              <div key={f.label} className="flex items-baseline gap-2">
                <dt className="sr-only">{f.label}</dt>
                <dd className="font-display text-4xl leading-none">{f.value}</dd>
                <span aria-hidden className="text-sm text-muted">{f.label}</span>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-sm text-muted">
            Ending: <span className="text-foreground">Christmas Eve · 24.12.2026</span>
          </p>
          <div className="mt-8">
            <Suspense fallback={<div className="h-12" />}>
              <HeroCta />
            </Suspense>
          </div>
        </div>
        <div className="animate-on-load overflow-hidden rounded-3xl shadow-[0_24px_48px_-28px_rgb(41_40_36/0.35)] [animation-delay:120ms]">
          <HeroIllustration className="block h-auto w-full" />
        </div>
      </Container>

      {/* Journey (players) or invitation (visitors) */}
      <section id="journey" aria-label="Hành trình" className="scroll-mt-(--header-height) pb-20 md:pb-28">
        <Container>
          <Suspense fallback={<JourneySkeleton />}>
            <Journey searchParams={searchParams} />
          </Suspense>
        </Container>
      </section>
    </main>
  );
}

async function HeroCta() {
  const session = await getPlayerSession().catch(() => null);
  return (
    <div className="flex flex-wrap gap-3">
      <Button asChild size="lg">
        <Link href={session ? "#daily-mission" : "#journey"}>
          {session ? "Tiếp tục nhiệm vụ hôm nay" : "Bắt đầu hành trình"}
        </Link>
      </Button>
      {session ? null : (
        <Button asChild size="lg" variant="outline">
          <Link href="#chapters">Xem bốn chặng</Link>
        </Button>
      )}
    </div>
  );
}

async function Journey({ searchParams }: { searchParams: PageProps<"/a-little-game-for-two">["searchParams"] }) {
  const [session, params] = await Promise.all([getPlayerSession(), searchParams]);

  if (session) {
    const view = await buildJourneyView(session, gameNow());
    return <JourneyApp view={view} />;
  }

  const ready = !!(await (await getGameStore()).getActiveGame().catch(() => null));
  return (
    <div className="flex flex-col gap-16 md:gap-20">
      <JoinPanel invalidLink={params.join === "invalid"} ready={ready} />
      <Overview />
    </div>
  );
}

/** Public preview: the shape of the journey, never anyone's answers. */
function Overview() {
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
      <div>
        <p className="eyebrow text-muted">Cách chơi</p>
        <h2 className="mt-3 font-display text-display-md font-medium text-balance">Một điều nhỏ mỗi tối, lúc 22:00</h2>
        <ul className="mt-6 flex flex-col gap-3">
          {principles.map((p) => (
            <li key={p} className="flex gap-3 text-[0.9375rem] leading-relaxed">
              <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-game-warm" />
              {p}
            </li>
          ))}
        </ul>
      </div>
      <ol id="chapters" className="grid scroll-mt-(--header-height) gap-4 sm:grid-cols-2">
        {CHAPTERS.map((c) => {
          const missions = MISSIONS.filter((m) => m.chapter === c.number);
          return (
            <li key={c.id} className="rounded-2xl bg-surface p-5">
              <div className="flex items-center gap-3">
                <MissionIllustration motif={missions[0].motif} chapter={c.number} size="sm" />
                <div>
                  <p className="text-xs text-muted">Chapter {String(c.number).padStart(2, "0")}</p>
                  <p className="font-display text-xl leading-tight">{c.title}</p>
                </div>
              </div>
              <ul className="mt-4 flex flex-col gap-1.5 text-sm text-muted">
                {missions.map((m) => (
                  <li key={m.id}>
                    <span className="tabular-nums">Day {String(m.day).padStart(2, "0")}</span> · {m.title}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function JourneySkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang mở hành trình" className="flex flex-col gap-6">
      <div className="h-56 animate-pulse rounded-2xl bg-surface" />
      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <div className="hidden h-96 animate-pulse rounded-2xl bg-surface/70 lg:block" />
        <div className="h-96 animate-pulse rounded-2xl bg-surface" />
      </div>
    </div>
  );
}

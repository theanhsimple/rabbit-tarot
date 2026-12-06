import {
  Archive,
  BatteryLow,
  Baby,
  Brush,
  Clock3,
  Coffee,
  Compass,
  Feather,
  HandHeart,
  Heart,
  HeartHandshake,
  KeyRound,
  ListOrdered,
  Mail,
  Music,
  Palette,
  Send,
  Spline,
  Star,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";

const MOTIFS: Record<string, LucideIcon> = {
  palette: Palette,
  three: ListOrdered,
  music: Music,
  child: Baby,
  key: KeyRound,
  box: Archive,
  clock: Clock3,
  battery: BatteryLow,
  hands: HandHeart,
  letter: Mail,
  brush: Brush,
  hug: HeartHandshake,
  feather: Feather,
  cup: Coffee,
  heart: Heart,
  sun: Sun,
  compass: Compass,
  thread: Spline,
  envelope: Send,
  star: Star,
};

/** Chapter tints: peach, blue, green, warm — soft surfaces only. */
const CHAPTER_TINT: Record<number, string> = {
  1: "bg-game-peach text-[#9a6a4f]",
  2: "bg-game-blue/45 text-[#4f6880]",
  3: "bg-game-green/40 text-[#5b6c54]",
  4: "bg-game-warm/35 text-[#8c5b40]",
};

export function chapterTint(chapter: number) {
  return CHAPTER_TINT[chapter] ?? CHAPTER_TINT[1];
}

/** A quiet illustration tile for a mission: chapter tint, a paper circle and a line icon. */
export function MissionIllustration({
  motif,
  chapter,
  className,
  size = "md",
}: {
  motif: string;
  chapter: number;
  className?: string;
  size?: "sm" | "md";
}) {
  const Icon = MOTIFS[motif] ?? Star;
  return (
    <div
      aria-hidden
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl",
        chapterTint(chapter),
        size === "md" ? "size-24 md:size-28" : "size-11 rounded-lg",
        className,
      )}
    >
      {size === "md" ? (
        <>
          <span className="absolute -right-4 -bottom-5 size-20 rounded-full bg-white/45" />
          <span className="absolute top-3 left-3 size-2 rounded-full bg-white/70" />
        </>
      ) : null}
      <Icon className={cn("relative", size === "md" ? "size-9" : "size-5")} strokeWidth={1.25} />
    </div>
  );
}

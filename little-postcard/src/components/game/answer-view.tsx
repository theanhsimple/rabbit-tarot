import { ExternalLink, Music } from "lucide-react";
import type { Mission } from "@/lib/game/missions";
import type { ResponseContent } from "@/lib/game/types";
import type { MediaView } from "@/lib/game/view";

/** Read-only rendering of one answer (mine, the other player's, or in the recap). */
export function AnswerView({
  mission,
  content,
  media,
  compact = false,
}: {
  mission: Mission;
  content: ResponseContent;
  media: MediaView[];
  compact?: boolean;
}) {
  const choices = (content.choices ?? [])
    .map((id) => mission.choices?.find((c) => c.id === id))
    .filter((c) => c !== undefined);
  const images = media.filter((m) => m.type === "image");
  const audio = media.filter((m) => m.type === "audio");
  const musicHref = safeHref(content.music?.url);

  return (
    <div className="flex flex-col gap-3">
      {choices.length || content.color ? (
        <ul className="flex flex-wrap gap-2">
          {choices.map((c) => (
            <li key={c.id} className="inline-flex items-center gap-2 rounded-full bg-game-ivory px-3 py-1.5 text-sm">
              {c.color ? <span aria-hidden className="size-4 rounded-full ring-1 ring-black/5" style={{ background: c.color }} /> : null}
              {c.label}
            </li>
          ))}
          {content.color ? (
            <li className="inline-flex items-center gap-2 rounded-full bg-game-ivory px-3 py-1.5 text-sm">
              <span aria-hidden className="size-4 rounded-full ring-1 ring-black/5" style={{ background: content.color }} />
              Màu riêng {content.color}
            </li>
          ) : null}
        </ul>
      ) : null}

      {content.emoji?.length ? (
        <p className="text-2xl tracking-[0.2em]" aria-label={`Biểu tượng: ${content.emoji.join(" ")}`}>
          {content.emoji.join("")}
        </p>
      ) : null}

      {content.text ? (
        <p className={compact ? "line-clamp-4 text-sm leading-relaxed whitespace-pre-line" : "text-[0.9375rem] leading-relaxed whitespace-pre-line"}>
          {content.text}
        </p>
      ) : null}

      {content.music ? (
        <div className="flex items-center gap-3 rounded-lg bg-game-ivory px-3 py-2.5 text-sm">
          <Music aria-hidden className="size-4 shrink-0 text-muted" strokeWidth={1.5} />
          <span className="min-w-0 flex-1 truncate">{content.music.title ?? "Một bài hát"}</span>
          {musicHref ? (
            <a
              href={musicHref}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex min-h-9 items-center gap-1 text-xs text-muted underline-offset-4 hover:text-foreground hover:underline"
            >
              Mở <ExternalLink aria-hidden className="size-3" />
            </a>
          ) : null}
        </div>
      ) : null}

      {images.length ? (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {images.map((m) => (
            <li key={m.id}>
              {/* Private files are served by an authenticated route, not the image optimiser */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt="Ảnh đã chia sẻ" loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
            </li>
          ))}
        </ul>
      ) : null}

      {audio.map((m) => (
        <audio key={m.id} controls preload="metadata" src={m.url} className="w-full">
          Trình duyệt chưa phát được ghi âm này.
        </audio>
      ))}
    </div>
  );
}

function safeHref(url?: string) {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

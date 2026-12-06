"use client";

import { useEffect, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { moodLabel } from "@/lib/game/emotions";
import type { CheckinView } from "@/lib/game/view";

export interface PostcardData {
  names: string[];
  completed: number;
  shared: number;
  topMoods: string[];
  series: { color: string; checkins: CheckinView[] }[];
  closing: string;
}

const W = 1200;
const H = 1500;

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

async function drawPostcard(data: PostcardData): Promise<Blob> {
  const serif = cssVar("--font-cormorant") || "Georgia, serif";
  const sans = cssVar("--font-inter") || "system-ui, sans-serif";
  await Promise.all([
    document.fonts.load(`500 96px ${serif}`),
    document.fonts.load(`italic 400 40px ${serif}`),
    document.fonts.load(`400 24px ${sans}`),
  ]).catch(() => undefined);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const ink = "#292824";
  const muted = "#777a73";

  ctx.fillStyle = "#F8F6F1";
  ctx.fillRect(0, 0, W, H);
  // card
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(60, 60, W - 120, H - 120, 24);
  ctx.fill();
  ctx.strokeStyle = "#E7E8E2";
  ctx.lineWidth = 2;
  ctx.stroke();

  // stamp
  ctx.save();
  ctx.translate(W - 210, 210);
  ctx.strokeStyle = "#DDAE91";
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#F3E5DA";
  ctx.beginPath();
  ctx.arc(0, 0, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.font = `500 34px ${serif}`;
  ctx.fillText("24.12", 0, -2);
  ctx.font = `400 18px ${sans}`;
  ctx.fillText("2026", 0, 28);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.fillStyle = muted;
  ctx.font = `500 20px ${sans}`;
  ctx.fillText("A LITTLE GAME FOR TWO", 130, 170);
  ctx.fillStyle = ink;
  ctx.font = `500 104px ${serif}`;
  ctx.fillText("Our Little", 124, 300);
  ctx.font = `italic 400 104px ${serif}`;
  ctx.fillText("Journey", 124, 400);

  ctx.font = `400 30px ${sans}`;
  ctx.fillStyle = ink;
  ctx.fillText(data.names.join("  &  "), 130, 480);

  // numbers
  const stats = [
    [String(data.completed), "little moments"],
    [String(data.shared), "khoảnh khắc chung"],
    ["20", "ngày"],
  ];
  stats.forEach(([n, l], i) => {
    const x = 130 + i * 300;
    ctx.fillStyle = ink;
    ctx.font = `500 88px ${serif}`;
    ctx.fillText(n, x, 640);
    ctx.fillStyle = muted;
    ctx.font = `400 24px ${sans}`;
    ctx.fillText(l, x, 680);
  });

  // mood line
  const top = 760;
  const left = 130;
  const width = W - 260;
  const height = 200;
  ctx.strokeStyle = "#E7E8E2";
  ctx.lineWidth = 1;
  for (let v = 1; v <= 5; v++) {
    const y = top + ((5 - v) / 4) * height;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + width, y);
    ctx.stroke();
  }
  const px = (day: number) => left + ((day - 1) / 19) * width;
  const py = (v: number) => top + ((5 - v) / 4) * height;
  for (const s of data.series) {
    const byDay = new Map(s.checkins.map((c) => [c.day, c.moodScore]));
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (let d = 2; d <= 20; d++) {
      const a = byDay.get(d - 1);
      const b = byDay.get(d);
      if (a && b) {
        ctx.beginPath();
        ctx.moveTo(px(d - 1), py(a));
        ctx.lineTo(px(d), py(b));
        ctx.stroke();
      }
    }
    for (const [d, v] of byDay) {
      ctx.beginPath();
      ctx.arc(px(d), py(v), 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = muted;
  ctx.font = `400 20px ${sans}`;
  ctx.fillText("Mood Journey · Day 01 – 20", left, top + height + 44);

  // moods
  if (data.topMoods.length) {
    let x = 130;
    const y = 1060;
    ctx.font = `400 26px ${sans}`;
    for (const m of data.topMoods) {
      const label = moodLabel(m);
      const w = ctx.measureText(label).width + 48;
      ctx.fillStyle = "#F3E5DA";
      ctx.beginPath();
      ctx.roundRect(x, y - 36, w, 52, 26);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.fillText(label, x + 24, y);
      x += w + 14;
    }
  }

  // closing
  ctx.fillStyle = ink;
  ctx.font = `italic 400 36px ${serif}`;
  wrap(ctx, data.closing, W - 260).slice(0, 5).forEach((line, i) => ctx.fillText(line, 130, 1160 + i * 46));

  ctx.fillStyle = muted;
  ctx.font = `400 20px ${sans}`;
  ctx.fillText("A Little Game for Two · Little Postcard · Christmas Eve 2026", 130, H - 110);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
}

/** Digital Postcard “Our Little Journey”: drawn in the browser, downloaded or shared as a PNG. */
export function PostcardExport({ data }: { data: PostcardData }) {
  const [url, setUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const blob = await drawPostcard(data);
      const f = new File([blob], "our-little-journey.png", { type: "image/png" });
      setFile(f);
      setUrl(URL.createObjectURL(blob));
      setCanShare(typeof navigator.canShare === "function" && navigator.canShare({ files: [f] }));
    } catch {
      setError("Chưa tạo được postcard trên trình duyệt này.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Postcard Our Little Journey" className="mx-auto w-full max-w-sm rounded-xl shadow-[0_12px_32px_-12px_rgb(41_40_36/0.3)]" />
      ) : null}
      <div className="flex flex-wrap justify-center gap-3">
        {!url ? (
          <Button size="lg" onClick={create} disabled={busy}>
            {busy ? "Đang vẽ postcard…" : "Tạo Digital Postcard"}
          </Button>
        ) : (
          <>
            <Button size="lg" asChild>
              <a href={url} download="our-little-journey.png">
                <Download aria-hidden /> Tải về
              </a>
            </Button>
            {canShare && file ? (
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigator.share({ files: [file], title: "Our Little Journey" }).catch(() => undefined)}
              >
                <Share2 aria-hidden /> Chia sẻ
              </Button>
            ) : null}
          </>
        )}
      </div>
      {error ? <p className="text-center text-sm text-destructive">{error}</p> : null}
      <p className="text-center text-xs text-muted">Postcard chỉ có số liệu và cảm xúc chung, không chứa câu trả lời riêng.</p>
    </div>
  );
}

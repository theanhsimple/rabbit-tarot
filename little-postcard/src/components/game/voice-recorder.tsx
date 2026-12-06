"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Mic, Square, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

const MAX_SECONDS = 120;

const noopSubscribe = () => () => {};

function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  for (const type of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

/**
 * Records a short voice note in the browser, or lets the player pick an
 * audio file instead. Hands the result to `onFile` for upload.
 */
export function VoiceRecorder({ onFile, busy }: { onFile: (file: File) => void; busy: boolean }) {
  const supported = useSyncExternalStore(
    noopSubscribe,
    () => pickMime() !== null && !!navigator.mediaDevices?.getUserMedia,
    () => true,
  );
  const [recState, setState] = useState<"idle" | "recording">("idle");
  const state = supported ? recState : "unsupported";
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearInterval(timer.current);
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickMime() ?? "";
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timer.current) window.clearInterval(timer.current);
        const type = rec.mimeType || "audio/webm";
        const blob = new Blob(chunks.current, { type });
        const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        if (blob.size > 0) onFile(new File([blob], `ghi-am.${ext}`, { type }));
        setState("idle");
      };
      recorder.current = rec;
      rec.start(1000);
      setSeconds(0);
      setState("recording");
      timer.current = window.setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= MAX_SECONDS && rec.state === "recording") rec.stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      setError("Chưa dùng được micro. Bạn kiểm tra quyền micro của trình duyệt, hoặc tải lên một tệp ghi âm.");
    }
  }

  function stop() {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  const mm = String(Math.floor(seconds / 60)).padStart(1, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        {state === "recording" ? (
          <Button type="button" onClick={stop} variant="default">
            <Square aria-hidden className="size-3.5 fill-current" /> Dừng ghi âm
          </Button>
        ) : (
          <Button type="button" onClick={start} disabled={state === "unsupported" || busy} variant="outline">
            <Mic aria-hidden /> Bắt đầu ghi âm
          </Button>
        )}
        <Button type="button" variant="ghost" disabled={busy || state === "recording"} onClick={() => fileInput.current?.click()}>
          <Upload aria-hidden /> Tải tệp âm thanh
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="audio/*"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
            e.target.value = "";
          }}
        />
      </div>
      <p aria-live="polite" className="text-xs text-muted">
        {state === "recording" ? (
          <span className="inline-flex items-center gap-2 text-foreground">
            <span aria-hidden className="size-2 animate-pulse rounded-full bg-series-me" />
            Đang ghi {mm}:{ss} · tối đa 2 phút
          </span>
        ) : state === "unsupported" ? (
          "Trình duyệt này chưa ghi âm trực tiếp được. Bạn có thể tải lên một tệp ghi âm."
        ) : (
          "Khoảng 30 giây là đủ. Ghi âm chỉ hai bạn nghe được."
        )}
      </p>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

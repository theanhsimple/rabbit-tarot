"use client";

import { useActionState } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { joinWithCode, type JoinState } from "@/app/a-little-game-for-two/actions";

/** Visitors: enter an access code (or open the invitation link). */
export function JoinPanel({ invalidLink, ready }: { invalidLink: boolean; ready: boolean }) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinWithCode, {});
  const error = state.error ?? (invalidLink ? "Đường dẫn mời này không còn dùng được. Bạn nhập mã mời mới giúp mình nhé." : null);

  return (
    <div className="mx-auto max-w-lg rounded-2xl bg-surface p-6 text-center shadow-[0_12px_32px_-16px_rgb(41_40_36/0.18)] md:p-10">
      <span aria-hidden className="mx-auto flex size-12 items-center justify-center rounded-full bg-game-peach">
        <KeyRound className="size-5 text-[#9a6a4f]" strokeWidth={1.5} />
      </span>
      <h2 id="join-title" className="mt-5 font-display text-display-sm font-medium">Hành trình này dành cho hai người</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {ready
          ? "Nhập mã mời bạn nhận được, hoặc mở đường dẫn mời. Câu trả lời, ảnh, ghi âm và cảm xúc luôn được giữ riêng."
          : "Hành trình chưa được thiết lập. Khi có mã mời, bạn có thể vào từ đây."}
      </p>
      <form action={action} className="mt-6 flex flex-col gap-3 text-left">
        <label htmlFor="access-code" className="text-sm font-medium">Mã mời</label>
        <input
          id="access-code"
          name="code"
          required
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="XXXX-XXXX-XXXX"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "access-code-error" : undefined}
          className="h-12 rounded-xl border border-border bg-game-ivory px-4 text-center font-mono text-lg tracking-[0.2em] uppercase outline-none focus:border-foreground/50"
        />
        {error ? (
          <p id="access-code-error" role="alert" className="text-sm text-destructive">{error}</p>
        ) : null}
        <Button type="submit" size="lg" disabled={pending || !ready}>
          {pending ? "Đang mở…" : "Bắt đầu hành trình"}
        </Button>
      </form>
    </div>
  );
}

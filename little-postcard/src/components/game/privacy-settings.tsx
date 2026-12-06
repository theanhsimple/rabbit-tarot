"use client";

import { useState } from "react";
import { Copy, LogOut } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { issueAccessCode, leaveJourney, revokeAccess, updateSharing } from "@/app/a-little-game-for-two/actions";
import { useAction, useJourney } from "./journey-context";

/** Privacy: what the other player can see, invitations (owner) and leaving this device. */
export function PrivacySettings() {
  const { view } = useJourney();
  const { me, partner } = view;
  const action = useAction();

  return (
    <section aria-labelledby="privacy-title" className="rounded-2xl border border-border bg-surface/60 p-5 md:p-8">
      <p className="eyebrow text-muted">Quyền riêng tư</p>
      <h2 id="privacy-title" className="mt-2 font-display text-display-sm font-medium">Những gì người còn lại thấy</h2>
      <p className="mt-1 max-w-xl text-sm text-muted">
        {partner ? partner.name : "Người còn lại"} luôn thấy bạn đã hoàn thành nhiệm vụ nào. Câu trả lời, ảnh, ghi âm
        và check-in cảm xúc chỉ hiện ra khi bạn bật chia sẻ, và bạn có thể tắt bất cứ lúc nào.
      </p>

      <div className="mt-5 flex flex-col divide-y divide-border">
        <Toggle
          label="Chia sẻ câu trả lời, ảnh và ghi âm"
          description={partner?.shareResponses ? `${partner.name} đang chia sẻ câu trả lời với bạn.` : undefined}
          checked={me.shareResponses}
          disabled={action.pending}
          onChange={(v) => action.run(() => updateSharing({ shareResponses: v }))}
        />
        <Toggle
          label="Chia sẻ check-in cảm xúc"
          description={
            view.jointView
              ? "Cả hai đều đồng ý · biểu đồ chung đang mở."
              : partner?.shareEmotions
                ? `${partner.name} đã đồng ý xem chung. Bật để mở biểu đồ chung.`
                : "Biểu đồ chung chỉ mở khi cả hai cùng bật."
          }
          checked={me.shareEmotions}
          disabled={action.pending}
          onChange={(v) => action.run(() => updateSharing({ shareEmotions: v }))}
        />
      </div>
      <p aria-live="polite" className="mt-2 text-sm text-destructive empty:hidden">{action.error}</p>

      {view.management ? <Invitations /> : null}

      <form action={leaveJourney} className="mt-6 border-t border-border pt-5">
        <Button type="submit" variant="ghost" className="-ml-3">
          <LogOut aria-hidden /> Rời hành trình trên thiết bị này
        </Button>
        <p className="text-xs text-muted">Bạn có thể vào lại bằng mã mời của mình.</p>
      </form>
    </section>
  );
}

function Toggle({
  label,
  description,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {description ? <span className="block text-xs text-muted">{description}</span> : null}
      </span>
      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden
          className={cn(
            "h-7 w-12 rounded-full transition-colors duration-300 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
            checked ? "bg-series-me" : "bg-surface-secondary",
          )}
        />
        <span
          aria-hidden
          className={cn(
            "absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform duration-300 ease-soft",
            checked && "translate-x-5",
          )}
        />
      </span>
    </label>
  );
}

function Invitations() {
  const { view } = useJourney();
  const [issued, setIssued] = useState<{ id: string; code: string } | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const action = useAction();

  const link = issued ? `${window.location.origin}/a-little-game-for-two/join?code=${issued.code}` : "";

  return (
    <div className="mt-6 border-t border-border pt-5">
      <h3 className="text-sm font-medium">Lời mời & quyền truy cập</h3>
      <p className="mt-1 text-xs text-muted">
        Tạo mã mới sẽ làm mã cũ ngừng hoạt động. Thu hồi sẽ đăng xuất người đó trên mọi thiết bị; dữ liệu của họ vẫn được giữ nguyên.
      </p>
      <ul className="mt-3 flex flex-col gap-3">
        {view.management!.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 rounded-xl bg-game-ivory p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">
                {p.name} {p.isSelf ? <span className="font-normal text-muted">(bạn)</span> : null}
              </p>
              <p className="text-xs text-muted">
                {p.label} · {p.revoked ? "Chưa có quyền truy cập" : "Đang tham gia"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {confirming === p.id ? (
                <>
                  <span className="self-center text-sm">Thu hồi quyền của {p.name}?</span>
                  <Button size="sm" variant="outline" disabled={action.pending} onClick={() => action.run(() => revokeAccess(p.id), () => setConfirming(null))}>
                    Thu hồi
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirming(null)}>
                    Không
                  </Button>
                </>
              ) : p.isSelf ? null : (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={action.pending}
                    onClick={() =>
                      action.run(() => issueAccessCode(p.id), (data) => {
                        if (data) setIssued({ id: p.id, code: data.code });
                        setCopied(false);
                      })
                    }
                  >
                    Tạo mã mời mới
                  </Button>
                  {!p.revoked ? (
                    <Button size="sm" variant="ghost" onClick={() => setConfirming(p.id)}>
                      Thu hồi quyền
                    </Button>
                  ) : null}
                </>
              )}
            </div>
            {issued?.id === p.id ? (
              <div className="w-full rounded-lg bg-surface p-3 text-sm sm:basis-full">
                <p className="text-xs text-muted">Mã mời mới của {p.name} (chỉ hiện một lần):</p>
                <p className="mt-1 font-mono text-lg tracking-widest">{issued.code}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await navigator.clipboard.writeText(link).catch(() => undefined);
                      setCopied(true);
                    }}
                  >
                    <Copy aria-hidden /> {copied ? "Đã sao chép đường dẫn" : "Sao chép đường dẫn mời"}
                  </Button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="mt-2 text-sm text-destructive empty:hidden">{action.error}</p>
    </div>
  );
}

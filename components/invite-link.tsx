"use client";

import { ArrowLeft, Link2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";

import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { ErrorMessage } from "@/components/ui/message";
import { fetcher, fetchWithTimeout, postJson } from "@/lib/fetcher";
import { StaleNotice } from "@/components/stale-notice";

type InviteResponse = { invite: { inviteUrl: string } | null };

// 招待リンク画面（FR-024, 011）。今のリンクを表示し、管理者は発行し直しと無効化ができる
export function InviteLink({
  groupId,
  groupName,
  isAdmin,
  backHref,
}: {
  groupId: string;
  groupName: string;
  isAdmin: boolean;
  backHref: string;
}) {
  const url = `/api/groups/${groupId}/invite`;
  const { data, error: loadError, mutate } = useSWR<InviteResponse>(url, fetcher);
  const inviteUrl = data?.invite?.inviteUrl ?? null;
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setLoading(true);
    setError(null);
    try {
      await action();
    } catch {
      setError("操作に失敗しました。もう一度お試しください");
    }
    await mutate();
    setLoading(false);
  }

  function handleReissue() {
    if (!confirm("発行し直しますか？今のリンクは使えなくなります。")) return;
    run(() => postJson(url, { reissue: true }));
  }

  function handleRevoke() {
    if (!confirm("このリンクを無効にしますか？このリンクでは参加できなくなります。")) return;
    run(async () => {
      const res = await fetchWithTimeout(url, { method: "DELETE" });
      if (!res.ok) throw new Error(`failed: ${res.status}`);
    });
  }

  async function handleCopy() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedUrl(inviteUrl);
    } catch {
      // クリップボードAPIが使えない環境では、URLをそのまま表示しているのでコピーは手動で行う
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 pb-12 pt-4">
      <Link
        data-testid="invite-link-back"
        href={backHref}
        className="flex items-center gap-1 self-start text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        カレンダーに戻る
      </Link>

      <Card>
        <CardTitle>「{groupName}」に招待</CardTitle>
        <p className="mb-3 text-sm text-muted">
          招待リンクを受け取った人は、このグループに参加できます。期限はありません。
        </p>
        <StaleNotice error={loadError} hasData={data !== undefined} onRetry={() => void mutate()} />
        {error && <ErrorMessage testId="invite-link-error">{error}</ErrorMessage>}
        {data !== undefined && !inviteUrl && (
          <Button variant="secondary" onClick={() => run(() => postJson(url, {}))} loading={loading}>
            <Link2 className="size-4" aria-hidden="true" />
            <span data-testid="invite-generate">招待リンクを発行</span>
          </Button>
        )}
        {inviteUrl && (
          <div className="flex flex-col gap-2 rounded-lg bg-background p-3">
            <p data-testid="invite-url" className="break-all text-sm text-foreground">
              {inviteUrl}
            </p>
            <Button data-testid="invite-copy" variant="secondary" type="button" onClick={handleCopy}>
              {copiedUrl === inviteUrl ? "コピーしました" : "コピー"}
            </Button>
          </div>
        )}
        {inviteUrl && isAdmin && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button data-testid="invite-reissue" variant="secondary" onClick={handleReissue} disabled={loading}>
              発行し直す
            </Button>
            <Button data-testid="invite-revoke" variant="secondary" onClick={handleRevoke} disabled={loading}>
              無効にする
            </Button>
          </div>
        )}
      </Card>
    </main>
  );
}

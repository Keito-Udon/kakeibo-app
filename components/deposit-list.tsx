"use client";

import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";

import { Card } from "@/components/ui/card";
import { ErrorMessage } from "@/components/ui/message";
import { fetcher, fetchWithTimeout } from "@/lib/fetcher";
import { formatYen } from "@/lib/format";
import { revalidateGroup } from "@/lib/swr-cache";
import { StaleNotice } from "@/components/stale-notice";

// 他メンバーの変更を数秒以内に反映する（009 FR-012）
const POLL_INTERVAL_MS = 3000;

type DepositListResponse = {
  balance: number | null;
  deposits: {
    id: string;
    amount: number;
    depositedOn: string;
    memo: string;
    paidBy: { displayName: string };
    canModify: boolean;
  }[];
};

function formatDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return `${year}年${month}月${day}日`;
}

export function DepositList({ groupId, backHref }: { groupId: string; backHref: string }) {
  const { data, error: loadError, mutate } = useSWR<DepositListResponse>(`/api/groups/${groupId}/deposits`, fetcher, {
    refreshInterval: POLL_INTERVAL_MS,
  });
  const balance = data?.balance ?? null;
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(depositId: string) {
    if (!confirm("この入金を削除しますか？")) return;
    setError(null);
    try {
      const res = await fetchWithTimeout(`/api/groups/${groupId}/deposits/${depositId}`, { method: "DELETE" });
      if (res.status === 404) {
        setError("この入金は既に削除されています");
      } else if (!res.ok) {
        setError(`削除に失敗しました（${res.status}）`);
      }
    } catch {
      setError("通信に失敗しました。一覧を確認してください");
    }
    await mutate();
    await revalidateGroup(groupId);
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pb-12 pt-4">
      <Link
        data-testid="deposits-back"
        href={backHref}
        className="flex items-center gap-1 self-start text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        カレンダーに戻る
      </Link>

      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">入金</h1>
          {balance !== null && (
            <p data-testid="deposit-balance" className="text-sm text-muted">
              財布の残高{" "}
              <span className={`text-lg font-bold ${balance < 0 ? "text-danger" : "text-foreground"}`}>
                {formatYen(balance)}
              </span>
            </p>
          )}
        </div>
        <Link
          data-testid="deposit-add"
          href="/deposits/new"
          className="flex items-center gap-1 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <Plus className="size-4" aria-hidden="true" />
          記録
        </Link>
      </header>

      <StaleNotice error={loadError} hasData={data !== undefined} onRetry={() => void mutate()} />
      {error && <ErrorMessage testId="deposit-error">{error}</ErrorMessage>}

      {data !== undefined && data.deposits.length === 0 ? (
        <Card>
          <p data-testid="deposit-empty" className="text-center text-sm text-muted">
            入金はまだありません。共有の財布に入れたお金を記録すると、残高が表示されます。
          </p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {data?.deposits.map((deposit) => (
            <li
              key={deposit.id}
              data-testid="deposit-item"
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-lg font-bold text-foreground">{formatYen(deposit.amount)}</p>
                {deposit.memo !== "" && (
                  <p className="whitespace-pre-wrap text-sm text-foreground [overflow-wrap:anywhere]">
                    {deposit.memo}
                  </p>
                )}
                <p className="break-all text-xs text-muted">
                  {formatDate(deposit.depositedOn)}・{deposit.paidBy.displayName}
                </p>
              </div>
              {deposit.canModify && (
                <div className="flex shrink-0 gap-1">
                  <Link
                    data-testid="deposit-edit"
                    href={`/deposits/${deposit.id}/edit`}
                    aria-label="編集"
                    className="rounded-lg p-2 text-muted hover:bg-background hover:text-foreground"
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </Link>
                  <button
                    data-testid="deposit-delete"
                    type="button"
                    aria-label="削除"
                    onClick={() => handleDelete(deposit.id)}
                    className="rounded-lg p-2 text-muted hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

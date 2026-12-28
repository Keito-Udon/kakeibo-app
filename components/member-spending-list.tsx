"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import useSWR from "swr";

import { MemberSpendingItem } from "@/components/member-spending";
import { monthSummaryKey } from "@/components/month-calendar";
import type { MonthSummaryResponse } from "@/lib/budget";
import { fetcher } from "@/lib/fetcher";
import { formatYearMonth, formatYen } from "@/lib/format";
import { StaleNotice } from "@/components/stale-notice";

// 他メンバーの変更を数秒以内に反映する（012 FR-005）
const POLL_INTERVAL_MS = 3000;

// 全員の支払額（S-11）。名前と金額は省略しない
export function MemberSpendingList({ groupId, yearMonth }: { groupId: string; yearMonth: string }) {
  const { data, error: loadError, mutate } = useSWR<MonthSummaryResponse>(monthSummaryKey(groupId, yearMonth), fetcher, {
    refreshInterval: POLL_INTERVAL_MS,
  });

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-4 px-4 pb-12 pt-4">
      <Link
        data-testid="member-list-back"
        href={`/months/${yearMonth}`}
        className="flex items-center gap-1 self-start text-sm text-muted hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        カレンダーに戻る
      </Link>

      <header>
        <h1 className="text-xl font-bold text-foreground">{formatYearMonth(yearMonth)}の支払額</h1>
        {data && (
          <p data-testid="member-list-total" className="text-sm text-muted">
            合計 {formatYen(data.memberTotals.reduce((sum, m) => sum + m.amount, 0))}
          </p>
        )}
      </header>

      <StaleNotice error={loadError} hasData={data !== undefined} onRetry={() => void mutate()} />
      <div className="flex flex-col gap-2">
        {data?.memberTotals.map((member) => (
          <MemberSpendingItem key={member.userId} member={member} />
        ))}
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";

import { formatYen } from "@/lib/format";
import { splitMemberTotals } from "@/lib/member-summary";

// contracts/api.md の memberTotals の要素（lib/member-spending.ts の MemberTotal と同じ形）
type MemberTotal = {
  userId: string;
  displayName: string;
  amount: number;
  percent: number | null;
  colorIndex: number;
};

// グループへの参加順で色を割り当てる（research.md #4）。7人目以降は先頭から繰り返す
const BAR_COLORS = [
  "bg-sky-500",
  "bg-rose-400",
  "bg-amber-400",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-orange-500",
];

// カレンダーの左に置く、支払額の上位（contracts/screens.md）。名前と金額は省略しない。
// 幅はスマホで88px、640px以上で176px（research.md #1 の計測結果）
export function MemberSpending({
  memberTotals,
  listHref,
}: {
  memberTotals: MemberTotal[] | undefined;
  listHref: string;
}) {
  const { top, rest } = splitMemberTotals(memberTotals ?? []);
  return (
    <aside data-testid="member-spending" className="flex w-[88px] shrink-0 flex-col gap-2 sm:w-44">
      {top.map((member) => (
        <MemberSpendingItem key={member.userId} member={member} />
      ))}
      {/* 012: 残りは一覧で見る */}
      {rest && (
        <Link
          data-testid="member-spending-more"
          href={listHref}
          className="rounded-lg border border-border bg-surface p-1.5 text-xs font-medium text-primary shadow-sm hover:bg-background"
        >
          ほか{rest.count}人
          <span className="block break-all text-foreground">{formatYen(rest.amount)}</span>
        </Link>
      )}
    </aside>
  );
}

export function MemberSpendingItem({ member }: { member: MemberTotal }) {
  return (
    <div
      data-testid="member-spending-item"
      className="rounded-lg border border-border bg-surface p-1.5 shadow-sm"
    >
      <p
        data-testid="member-spending-name"
        className="break-all text-xs font-medium leading-tight text-foreground"
      >
        {member.displayName}
      </p>
      <p data-testid="member-spending-amount" className="break-all text-xs font-bold text-foreground">
        {formatYen(member.amount)}
      </p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-background">
        <div
          data-testid="member-spending-bar"
          className={`h-full ${member.colorIndex < 0 ? "bg-slate-400" : BAR_COLORS[member.colorIndex % BAR_COLORS.length]}`}
          style={{ width: `${member.percent ?? 0}%` }}
        />
      </div>
      <p data-testid="member-spending-percent" className="text-[10px] text-muted">
        {member.percent === null ? "支出なし" : `${member.percent}%`}
      </p>
    </div>
  );
}

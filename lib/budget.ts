import type { Group } from "@prisma/client";

import { prisma } from "@/lib/db";
import { addMonths, yearMonthOf } from "@/lib/date";
import { logger } from "@/lib/logger";
import { getMemberTotals, type MemberTotal } from "@/lib/member-spending";

export type MonthBudget = {
  setAmount: number; // その月の設定額（引き継ぎ後。FR-008）
  carryover: number; // 前月からの繰越額（マイナスあり。FR-010）
  total: number; // setAmount + carryover
};

export type MonthSummary = {
  budget: MonthBudget | null; // 予算開始月より前、または予算が1件もない場合は null
  spent: number;
  remaining: number | null;
};

export type MonthSummaryResponse = MonthSummary & {
  yearMonth: string;
  dailyTotals: Record<string, number>;
  memberTotals: MemberTotal[]; // 003: 支払者ごとの支払額。カレンダーと同じ取得でそろえる（research.md #2）
  useBudget: boolean; // 010: 月の予算を使うグループか
  budgetEditable: boolean; // この月の予算を決められるか
};

type BudgetSetting = { yearMonth: string; amount: number };
export type BudgetPeriod = { fromMonth: string; toMonth: string | null };

// 予算を使わなかった月か（010 data-model.md）
export function isPausedMonth(pauses: BudgetPeriod[], yearMonth: string): boolean {
  return pauses.some(
    (p) => p.fromMonth <= yearMonth && (p.toMonth === null || yearMonth < p.toMonth),
  );
}

// 繰越額・残額は保存せず、予算開始月から1か月ずつ積み上げて求める（research.md #5）
export function computeMonthSummary(
  budgets: BudgetSetting[],
  monthlyTotals: Record<string, number>,
  targetYearMonth: string,
  pauses: BudgetPeriod[] = [],
): MonthSummary {
  const spent = monthlyTotals[targetYearMonth] ?? 0;
  if (budgets.length === 0) {
    return { budget: null, spent, remaining: null };
  }

  const setAmounts = new Map(budgets.map((b) => [b.yearMonth, b.amount]));
  const startYearMonth = [...setAmounts.keys()].sort()[0];
  if (targetYearMonth < startYearMonth) {
    return { budget: null, spent, remaining: null };
  }

  let setAmount: number | null = null;
  let carryover = 0;
  for (let ym = startYearMonth; ; ym = addMonths(ym, 1)) {
    if (isPausedMonth(pauses, ym)) {
      // 使わなかった期間を挟んだら、繰越も設定額も引き継がない（010 FR-006）
      setAmount = null;
      carryover = 0;
    } else {
      setAmount = setAmounts.get(ym) ?? setAmount;
    }
    const remaining: number | null =
      setAmount === null ? null : setAmount + carryover - (monthlyTotals[ym] ?? 0);
    if (ym === targetYearMonth) {
      const budget =
        setAmount === null ? null : { setAmount, carryover, total: setAmount + carryover };
      return { budget, spent, remaining };
    }
    carryover = remaining ?? 0;
  }
}

export async function getMonthSummary(
  groupId: string,
  yearMonth: string,
): Promise<MonthSummaryResponse> {
  const [budgets, pauses, group] = await Promise.all([
    prisma.monthlyBudget.findMany({
      where: { groupId },
      select: { yearMonth: true, amount: true },
    }),
    prisma.budgetPause.findMany({
      where: { groupId },
      select: { fromMonth: true, toMonth: true },
    }),
    prisma.group.findUniqueOrThrow({ where: { id: groupId }, select: { useBudget: true } }),
  ]);
  const startYearMonth = budgets.map((b) => b.yearMonth).sort()[0];
  // 繰越の計算に必要な予算開始月から、表示月の末日までの支出を日別に集計する
  const fromYearMonth =
    startYearMonth && startYearMonth < yearMonth ? startYearMonth : yearMonth;

  const daily = await prisma.expenseRecord.groupBy({
    by: ["spentOn"],
    where: { groupId, spentOn: { gte: `${fromYearMonth}-01`, lte: `${yearMonth}-31` } },
    _sum: { amount: true },
  });

  const monthlyTotals: Record<string, number> = {};
  const dailyTotals: Record<string, number> = {};
  for (const row of daily) {
    const amount = row._sum.amount ?? 0;
    const ym = yearMonthOf(row.spentOn);
    monthlyTotals[ym] = (monthlyTotals[ym] ?? 0) + amount;
    if (ym === yearMonth) {
      dailyTotals[row.spentOn] = amount;
    }
  }

  return {
    yearMonth,
    ...computeMonthSummary(budgets, monthlyTotals, yearMonth, pauses),
    useBudget: group.useBudget,
    budgetEditable: group.useBudget && !isPausedMonth(pauses, yearMonth),
    dailyTotals,
    memberTotals: await getMemberTotals(groupId, yearMonth),
  };
}

// 同じ年月は上書きする。同時に変更された場合は後から保存された値が残る（Edge Cases）
export async function setMonthlyBudget(
  groupId: string,
  yearMonth: string,
  amount: number,
  userId: string,
) {
  const budget = await prisma.monthlyBudget.upsert({
    where: { groupId_yearMonth: { groupId, yearMonth } },
    update: { amount, updatedById: userId },
    create: { groupId, yearMonth, amount, updatedById: userId },
  });
  logger.info("budget.set", { groupId, yearMonth, amount, userId });
  return budget;
}

// この月の予算を決められるか（使わない設定と、使わなかった月は決められない）
export async function canSetBudget(groupId: string, yearMonth: string): Promise<boolean> {
  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { useBudget: true, budgetPauses: { select: { fromMonth: true, toMonth: true } } },
  });
  return !!group?.useBudget && !isPausedMonth(group.budgetPauses, yearMonth);
}

// 予算の決定画面が必要か。使い直した後は、その月以降の予算を決め直す（FR-001, FR-003, 010 FR-006）
export async function needsBudgetDecision(group: Pick<Group, "id" | "useBudget">): Promise<boolean> {
  if (!group.useBudget) return false;
  const restarted = await prisma.budgetPause.findFirst({
    where: { groupId: group.id, toMonth: { not: null } },
    orderBy: { toMonth: "desc" },
  });
  const count = await prisma.monthlyBudget.count({
    where: { groupId: group.id, yearMonth: { gte: restarted?.toMonth ?? "" } },
  });
  return count === 0;
}

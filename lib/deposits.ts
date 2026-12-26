import { prisma } from "@/lib/db";

// 日付の新しい順。同じ日は記録の新しい順（009 FR-004）
export function listDeposits(groupId: string) {
  return prisma.deposit.findMany({
    where: { groupId },
    orderBy: [{ depositedOn: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    include: { paidBy: { select: { id: true, displayName: true } } },
  });
}

// 財布の残高 ＝ 入金の合計 − 共有の財布から払った支出の合計。全期間（009 FR-010）。
// 入金が1件もないグループは、残高を使っていないので null（FR-011）。always なら 0 件でも返す（010）
export async function getBalance(
  groupId: string,
  { always = false }: { always?: boolean } = {},
): Promise<number | null> {
  const [deposits, expenses] = await Promise.all([
    prisma.deposit.aggregate({ where: { groupId }, _count: true, _sum: { amount: true } }),
    prisma.expenseRecord.aggregate({
      where: { groupId, fundSource: "WALLET" },
      _sum: { amount: true },
    }),
  ]);
  if (deposits._count === 0 && !always) return null;
  return (deposits._sum.amount ?? 0) - (expenses._sum.amount ?? 0);
}

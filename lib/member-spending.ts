import { prisma } from "@/lib/db";
import { DELETED_DISPLAY_NAME, DELETED_MEMBER_KEY } from "@/lib/deleted-user";

export type MemberTotal = {
  userId: string;
  displayName: string;
  amount: number; // その月に、このメンバーが支払者である支出の合計（0あり）
  percent: number | null; // 整数%。その月の支出合計が0なら null
  colorIndex: number; // グループへの参加順（0始まり）。月や順位が変わっても色を固定するため
};

// members はグループへの参加順に並んでいること（003 data-model.md, research.md #3, #4）
export function computeMemberShares(
  members: { userId: string; displayName: string }[],
  totalsByUserId: Record<string, number>,
  // 支払いはあるが、今はメンバーでない人
  formerMembers: { userId: string; displayName: string; deleted: boolean }[] = [],
): MemberTotal[] {
  // 内訳に出る合計は、退会した人の分も含めた月の支出合計（007 FR-022）
  const total = Object.values(totalsByUserId).reduce((sum, amount) => sum + amount, 0);
  const memberIds = new Set(members.map((m) => m.userId));
  const shares = members.map((m, colorIndex) => {
    const amount = totalsByUserId[m.userId] ?? 0;
    return {
      userId: m.userId,
      displayName: m.displayName,
      amount,
      percent: total === 0 ? null : Math.round((amount / total) * 100),
      colorIndex,
    };
  });
  // 抜けた人は1人ずつ、アカウントを削除した人（と不明な人）はまとめて1件（008 FR-022, 007 FR-022）
  const percentOf = (amount: number) => Math.round((amount / total) * 100);
  const named = new Map(
    formerMembers.filter((m) => !m.deleted).map((m) => [m.userId, m.displayName]),
  );
  let deletedTotal = 0;
  for (const [userId, amount] of Object.entries(totalsByUserId)) {
    if (memberIds.has(userId) || amount === 0) continue;
    const name = named.get(userId);
    if (name === undefined) {
      deletedTotal += amount;
    } else {
      shares.push({
        userId,
        displayName: `${name}（退出）`,
        amount,
        percent: percentOf(amount),
        colorIndex: -1, // 灰色
      });
    }
  }
  if (deletedTotal > 0) {
    shares.push({
      userId: DELETED_MEMBER_KEY,
      displayName: DELETED_DISPLAY_NAME,
      amount: deletedTotal,
      percent: percentOf(deletedTotal),
      colorIndex: -1,
    });
  }
  // 支払額の多い順。sort は安定なので、同額なら参加順のまま
  return shares.sort((x, y) => y.amount - x.amount);
}

// 表示中の月の、支払者ごとの支払額（FR-001: 記録した人ではなく支払者で数える）
export async function getMemberTotals(groupId: string, yearMonth: string): Promise<MemberTotal[]> {
  const [memberships, paid] = await Promise.all([
    prisma.groupMember.findMany({
      where: { groupId },
      orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
      include: { user: { select: { id: true, displayName: true } } },
    }),
    prisma.expenseRecord.groupBy({
      by: ["paidById"],
      where: { groupId, spentOn: { gte: `${yearMonth}-01`, lte: `${yearMonth}-31` } },
      _sum: { amount: true },
    }),
  ]);

  const totalsByUserId = Object.fromEntries(paid.map((row) => [row.paidById, row._sum.amount ?? 0]));
  const memberIds = new Set(memberships.map((m) => m.userId));
  const formerIds = Object.keys(totalsByUserId).filter((userId) => !memberIds.has(userId));
  const formerUsers = await prisma.user.findMany({
    where: { id: { in: formerIds } },
    select: { id: true, displayName: true, deletedAt: true },
  });
  return computeMemberShares(
    memberships.map((m) => ({ userId: m.user.id, displayName: m.user.displayName })),
    totalsByUserId,
    formerUsers.map((u) => ({
      userId: u.id,
      displayName: u.displayName,
      deleted: u.deletedAt !== null,
    })),
  );
}

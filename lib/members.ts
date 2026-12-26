import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { deleteGroupData } from "@/lib/group-data";
import { lockGroup } from "@/lib/groups";
import { logger } from "@/lib/logger";

// 画面にそのまま表示する理由を持つ、断りのエラー
export class MemberError extends Error {}

export async function listMembers(groupId: string) {
  const memberships = await prisma.groupMember.findMany({
    where: { groupId },
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    include: { user: { select: { displayName: true } } },
  });
  return memberships.map((m) => ({
    userId: m.userId,
    displayName: m.user.displayName,
    role: m.role,
  }));
}

// 人数や管理者の数の確認と変更は、グループの行を固定して順番に行う（008 research.md #1）
function withLockedGroup<T>(groupId: string, run: (tx: Prisma.TransactionClient) => Promise<T>) {
  return prisma.$transaction(async (tx) => {
    await lockGroup(tx, groupId);
    return run(tx);
  });
}

// 自分で退出する（008 FR-002〜004）。すでに抜けていれば何もしない
export async function leaveGroup(
  userId: string,
  groupId: string,
  { confirmDelete = false }: { confirmDelete?: boolean } = {},
) {
  await withLockedGroup(groupId, async (tx) => {
    const members = await tx.groupMember.findMany({ where: { groupId } });
    const self = members.find((m) => m.userId === userId);
    if (!self) return;
    const others = members.filter((m) => m.userId !== userId);

    if (others.length === 0) {
      if (!confirmDelete) {
        throw new MemberError(
          "最後のメンバーが退出すると、グループは記録ごと削除されます。もう一度お試しください",
        );
      }
      await deleteGroupData(tx, groupId);
    } else {
      if (self.role === "ADMIN" && !others.some((m) => m.role === "ADMIN")) {
        throw new MemberError("先に他の管理者を指定してください");
      }
      await tx.groupMember.delete({ where: { id: self.id } });
    }
    logger.info("member.leave", { userId, groupId, groupDeleted: others.length === 0 });
  });
}

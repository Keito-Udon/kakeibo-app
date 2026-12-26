import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

import { prisma } from "@/lib/db";
import { DELETED_DISPLAY_NAME, deletedLoginId } from "@/lib/deleted-user";
import { logger } from "@/lib/logger";

// 削除すると一緒に消えるグループ（自分しかいないグループ）
export function getGroupsToBeDeleted(userId: string) {
  return prisma.group.findMany({
    where: { members: { some: { userId }, every: { userId } } },
    select: { id: true, name: true },
    orderBy: { createdAt: "asc" },
  });
}

// 自分を除いたメンバーに合わせて、グループを引き継ぐか消す（007 FR-030, FR-031）
async function leaveGroup(tx: Prisma.TransactionClient, userId: string, groupId: string) {
  const others = await tx.groupMember.findMany({
    where: { groupId, userId: { not: userId } },
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
  });

  if (others.length === 0) {
    const where = { groupId };
    await tx.expenseRecord.deleteMany({ where });
    await tx.deposit.deleteMany({ where });
    await tx.monthlyBudget.deleteMany({ where });
    await tx.inviteToken.deleteMany({ where });
    await tx.groupMember.deleteMany({ where });
    await tx.group.delete({ where: { id: groupId } });
    return true;
  }

  if (!others.some((m) => m.role === "ADMIN")) {
    await tx.groupMember.update({ where: { id: others[0].id }, data: { role: "ADMIN" } });
  }
  return false;
}

// アカウントを削除する（007）。パスワードが違えば何も変えずに false。
// 利用者の行は残し、個人の情報と所属を消す（research.md #1）
export async function deleteAccount(userId: string, password: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt || !(await bcrypt.compare(password, user.passwordHash))) {
    // 同時に送られたもう一方が先に終わっていた場合も、ここで false になる
    return false;
  }

  await prisma.$transaction(async (tx) => {
    // 利用者、グループの順に固定して、同時の削除や参加を待たせる（research.md #2）
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const current = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    if (current.deletedAt) return;

    const memberships = await tx.groupMember.findMany({ where: { userId } });
    const groupIds = memberships.map((m) => m.groupId);
    if (groupIds.length > 0) {
      await tx.$queryRaw`SELECT id FROM "Group" WHERE id IN (${Prisma.join(groupIds)}) ORDER BY id FOR UPDATE`;
    }

    let deletedGroupCount = 0;
    for (const groupId of groupIds) {
      if (await leaveGroup(tx, userId, groupId)) deletedGroupCount += 1;
    }
    await tx.groupMember.deleteMany({ where: { userId } });
    await tx.refreshToken.deleteMany({ where: { userId } });
    await tx.user.update({
      where: { id: userId },
      data: {
        loginId: deletedLoginId(userId),
        displayName: DELETED_DISPLAY_NAME,
        passwordHash: "",
        recoveryCodeHash: null,
        selectedGroupId: null,
        deletedAt: new Date(),
        sessionVersion: { increment: 1 },
      },
    });
    logger.info("user.delete", { userId, deletedGroupCount });
  });
  return true;
}
